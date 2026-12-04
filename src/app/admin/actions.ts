"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  ADMIN_LOCALE_COOKIE,
  formatAdminPaymentStatus,
  getAdminLocale,
  localizeAdminError,
  normalizeAdminLocale,
  tAdmin,
} from "@/lib/admin-i18n";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import {
  authenticateAdmin,
  changeOwnAdminPassword,
  checkLoginRateLimit,
  clearLoginRateLimit,
  createInitialOwnerAdmin,
  createStaffAdminUser,
  getCurrentAdmin,
  getCurrentAdminSessionToken,
  recordFailedLoginAttempt,
  requireAdminPermission,
  resetStaffAdminPassword,
  revokeCurrentAdminSession,
  setAdminSessionCookie,
  setAdminUserActiveStatus,
  STAFF_ROLE_CODES,
  timingSafeEqualString,
  updateAdminUserDisplayName,
  updateAdminUserRole,
  type AdminRoleCode,
} from "@/lib/auth/admin-auth";
import { createCustomerPasswordResetLinkAdmin } from "@/lib/auth/customer-auth";
import {
  archiveProductAdmin,
  createProductAdmin,
  createVariantAdmin,
  deleteProductPermanentlyAdmin,
  updateProductAdmin,
  updateVariantStockAndPriceAdmin,
} from "@/lib/db/catalogue";
import { saveStorefrontSettingsAdmin } from "@/lib/db/storefront-settings";
import { parseThbToSatang } from "@/lib/money";
import { updateShippingFlatRateAdmin } from "@/lib/db/orders";
import {
  addOrderShipmentAdmin,
  reviewPaymentSubmissionAdmin,
  savePaymentInstructionsAdmin,
  updateOrderFulfilmentAdmin,
} from "@/lib/db/payments";
import { parseShippingThbToSatang, shippingSettingsSchema } from "@/lib/validation/checkout";
import {
  addShipmentSchema,
  fulfilmentUpdateSchema,
  paymentReviewSchema,
  paymentSettingsSchema,
} from "@/lib/validation/payment";
import {
  adminLoginSchema,
  adminSetupSchema,
  productFormSchema,
  variantFormSchema,
  variantQuickUpdateSchema,
} from "@/lib/validation/catalogue";

export interface ActionState {
  error?: string;
  success?: string;
}

async function getAdminActionClientIp(): Promise<string> {
  try {
    const h = await headers();
    return (
      h.get("cf-connecting-ip") ||
      h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "local"
    );
  } catch {
    return "local";
  }
}

export async function setupInitialOwnerAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const locale = await getAdminLocale();
  const ip = await getAdminActionClientIp();
  const setupRate = consumeRateLimit(`admin-setup:${ip}`, 5, 15 * 60 * 1000);
  if (!setupRate.allowed) {
    return {
      error: tAdmin(
        locale,
        `มีการลองตั้งค่าบ่อยเกินไป กรุณารออีก ${setupRate.retryAfterSec} วินาที`,
        `Too many setup attempts. Try again in ${setupRate.retryAfterSec} seconds.`
      ),
    };
  }

  const requiredBootstrapSecret = process.env.ADMIN_BOOTSTRAP_SECRET?.trim();
  if (requiredBootstrapSecret) {
    const providedSecret = String(formData.get("bootstrap_secret") ?? "").trim();
    const secretOk =
      Boolean(providedSecret) &&
      (await timingSafeEqualString(providedSecret, requiredBootstrapSecret));
    if (!secretOk) {
      return {
        error: tAdmin(
          locale,
          "รหัสยืนยันการตั้งค่าระบบ (ADMIN_BOOTSTRAP_SECRET) ไม่ถูกต้อง",
          "Invalid setup authorization code (ADMIN_BOOTSTRAP_SECRET)."
        ),
      };
    }
  }

  const parsed = adminSetupSchema.safeParse({
    email: formData.get("email"),
    display_name: formData.get("display_name"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error: localizeAdminError(locale, parsed.error.issues[0]?.message ?? "Invalid input"),
    };
  }

  try {
    await createInitialOwnerAdmin({
      email: parsed.data.email,
      displayName: parsed.data.display_name,
      password: parsed.data.password,
    });
    const auth = await authenticateAdmin(parsed.data.email, parsed.data.password);
    if (auth) {
      await setAdminSessionCookie(auth.sessionToken);
    }
  } catch (err) {
    return {
      error: localizeAdminError(
        locale,
        err instanceof Error ? err.message : "Failed to initialize owner admin"
      ),
    };
  }

  redirect("/admin");
}

export async function adminLoginAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const locale = await getAdminLocale();
  const parsed = adminLoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error: tAdmin(
        locale,
        "รูปแบบอีเมลหรือรหัสผ่านไม่ถูกต้อง",
        "Invalid email or password format."
      ),
    };
  }

  const ip = await getAdminActionClientIp();
  const ipRate = consumeRateLimit(`admin-login-ip:${ip}`, 20, 15 * 60 * 1000);
  if (!ipRate.allowed) {
    return {
      error: tAdmin(
        locale,
        `มีการพยายามเข้าสู่ระบบบ่อยเกินไป กรุณารออีก ${ipRate.retryAfterSec} วินาที`,
        `Too many login attempts. Try again in ${ipRate.retryAfterSec} seconds.`
      ),
    };
  }
  const rateKey = `${ip}:${parsed.data.email.toLowerCase()}`;
  const limit = checkLoginRateLimit(rateKey);
  if (!limit.allowed) {
    return {
      error: tAdmin(
        locale,
        `มีการพยายามเข้าสู่ระบบบ่อยเกินไป กรุณารออีก ${limit.retryAfterSec} วินาที`,
        `Too many login attempts. Try again in ${limit.retryAfterSec} seconds.`
      ),
    };
  }

  const result = await authenticateAdmin(parsed.data.email, parsed.data.password);
  if (!result) {
    recordFailedLoginAttempt(rateKey);
    return {
      error: tAdmin(locale, "อีเมลหรือรหัสผ่านไม่ถูกต้อง", "Invalid email or password."),
    };
  }

  clearLoginRateLimit(rateKey);
  await setAdminSessionCookie(result.sessionToken);
  redirect("/admin");
}

export async function adminLogoutAction(): Promise<void> {
  await revokeCurrentAdminSession();
  redirect("/admin/login");
}

export async function createProductAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const locale = await getAdminLocale();
  let admin;
  try {
    admin = await requireAdminPermission("products:write");
  } catch {
    return {
      error: tAdmin(
        locale,
        "ไม่มีสิทธิ์ดำเนินการ กรุณาเข้าสู่ระบบผู้ดูแลที่มีสิทธิ์จัดการสินค้า",
        "Unauthorized. Please sign in as an authorized admin."
      ),
    };
  }

  const parsed = productFormSchema.safeParse({
    slug: formData.get("slug"),
    title_th: formData.get("title_th"),
    title_en: formData.get("title_en"),
    description_th: formData.get("description_th"),
    description_en: formData.get("description_en"),
    category_slug: formData.get("category_slug"),
    collection_slug: formData.get("collection_slug"),
    size_guide_th: formData.get("size_guide_th") ?? "",
    size_guide_en: formData.get("size_guide_en") ?? "",
    seo_title_th: formData.get("seo_title_th") ?? "",
    seo_title_en: formData.get("seo_title_en") ?? "",
    seo_desc_th: formData.get("seo_desc_th") ?? "",
    seo_desc_en: formData.get("seo_desc_en") ?? "",
    status: formData.get("status"),
  });

  if (!parsed.success) {
    return {
      error: localizeAdminError(locale, parsed.error.issues[0]?.message ?? "Invalid product data"),
    };
  }

  let newId: string;
  try {
    newId = await createProductAdmin(admin.id, parsed.data);
  } catch (err) {
    return {
      error: localizeAdminError(
        locale,
        err instanceof Error ? err.message : "Failed to create product"
      ),
    };
  }

  revalidatePath("/th");
  revalidatePath("/en");
  revalidatePath("/th/shop");
  revalidatePath("/en/shop");
  revalidatePath("/admin/products");
  redirect(`/admin/products/${newId}`);
}

export async function updateProductAction(
  productId: string,
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const locale = await getAdminLocale();
  let admin;
  try {
    admin = await requireAdminPermission("products:write");
  } catch {
    return {
      error: tAdmin(locale, "ไม่มีสิทธิ์ดำเนินการ กรุณาเข้าสู่ระบบใหม่", "Unauthorized."),
    };
  }

  const parsed = productFormSchema.safeParse({
    slug: formData.get("slug"),
    title_th: formData.get("title_th"),
    title_en: formData.get("title_en"),
    description_th: formData.get("description_th"),
    description_en: formData.get("description_en"),
    category_slug: formData.get("category_slug"),
    collection_slug: formData.get("collection_slug"),
    size_guide_th: formData.get("size_guide_th") ?? "",
    size_guide_en: formData.get("size_guide_en") ?? "",
    seo_title_th: formData.get("seo_title_th") ?? "",
    seo_title_en: formData.get("seo_title_en") ?? "",
    seo_desc_th: formData.get("seo_desc_th") ?? "",
    seo_desc_en: formData.get("seo_desc_en") ?? "",
    status: formData.get("status"),
  });

  if (!parsed.success) {
    return {
      error: localizeAdminError(locale, parsed.error.issues[0]?.message ?? "Invalid product data"),
    };
  }

  try {
    await updateProductAdmin(admin.id, productId, {
      ...parsed.data,
      seo_title_th: formData.has("seo_title_th") ? parsed.data.seo_title_th : undefined,
      seo_title_en: formData.has("seo_title_en") ? parsed.data.seo_title_en : undefined,
      seo_desc_th: formData.has("seo_desc_th") ? parsed.data.seo_desc_th : undefined,
      seo_desc_en: formData.has("seo_desc_en") ? parsed.data.seo_desc_en : undefined,
    });
  } catch (err) {
    return {
      error: localizeAdminError(
        locale,
        err instanceof Error ? err.message : "Failed to update product"
      ),
    };
  }

  revalidatePath("/th");
  revalidatePath("/en");
  revalidatePath("/th/shop");
  revalidatePath("/en/shop");
  revalidatePath(`/admin/products/${productId}`);
  return {
    success: tAdmin(
      locale,
      "บันทึกการแก้ไขสินค้าและจดลง Audit Log เรียบร้อยแล้ว",
      "Product updated and recorded in audit log."
    ),
  };
}

export async function archiveProductAction(formData: FormData): Promise<void> {
  let admin;
  try {
    admin = await requireAdminPermission("products:write");
  } catch {
    redirect("/admin/login");
  }
  const productId = String(formData.get("product_id") ?? "");
  if (!productId) return;
  await archiveProductAdmin(admin.id, productId);
  revalidatePath("/th");
  revalidatePath("/en");
  revalidatePath("/th/shop");
  revalidatePath("/en/shop");
  revalidatePath("/admin/products");
}

export async function deleteProductPermanentlyAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const locale = await getAdminLocale();
  let admin;
  try {
    admin = await requireAdminPermission("products:write");
    if (!admin.permissions.includes("inventory:adjust")) {
      throw new Error("Forbidden");
    }
  } catch {
    return {
      error: tAdmin(
        locale,
        "เฉพาะเจ้าของร้านหรือผู้จัดการร้านเท่านั้นที่ลบสินค้าถาวรได้",
        "Only Owner or Store Manager can permanently delete products."
      ),
    };
  }

  const productId = String(formData.get("product_id") ?? "").trim();
  if (!productId) {
    return {
      error: tAdmin(locale, "ไม่พบรหัสสินค้า", "Missing product ID."),
    };
  }

  try {
    await deleteProductPermanentlyAdmin(admin.id, productId);
  } catch (err) {
    return {
      error: localizeAdminError(
        locale,
        err instanceof Error ? err.message : "Failed to delete product"
      ),
    };
  }

  revalidatePath("/th");
  revalidatePath("/en");
  revalidatePath("/th/shop");
  revalidatePath("/en/shop");
  revalidatePath("/admin/products");
  revalidatePath("/admin");
  return {
    success: tAdmin(
      locale,
      "ลบสินค้าถาวรและบันทึก Audit Log เรียบร้อยแล้ว",
      "Product permanently deleted and recorded in audit log."
    ),
  };
}

export async function createVariantAction(
  productId: string,
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const locale = await getAdminLocale();
  let admin;
  try {
    admin = await requireAdminPermission("products:write");
  } catch {
    return {
      error: tAdmin(locale, "ไม่มีสิทธิ์ดำเนินการ กรุณาเข้าสู่ระบบใหม่", "Unauthorized."),
    };
  }

  const parsed = variantFormSchema.safeParse({
    sku: formData.get("sku"),
    color_th: formData.get("color_th"),
    color_en: formData.get("color_en"),
    size: formData.get("size"),
    price_thb: formData.get("price_thb"),
    compare_at_thb: formData.get("compare_at_thb") ?? "",
    ready_stock_qty: formData.get("ready_stock_qty") ?? 0,
    preorder_enabled: formData.get("preorder_enabled") === "on",
    preorder_cap_qty: formData.get("preorder_cap_qty") ?? "",
    preorder_eta_th: formData.get("preorder_eta_th") ?? "",
    preorder_eta_en: formData.get("preorder_eta_en") ?? "",
    preorder_terms_th: formData.get("preorder_terms_th") ?? "",
    preorder_terms_en: formData.get("preorder_terms_en") ?? "",
    is_active: formData.get("is_active") !== "off",
  });

  if (!parsed.success) {
    return {
      error: localizeAdminError(locale, parsed.error.issues[0]?.message ?? "Invalid variant data"),
    };
  }

  // Least-privilege RBAC: roles without `inventory:adjust` (e.g. catalogue_editor) cannot inject initial stock or pre-order caps
  if (
    !admin.permissions.includes("inventory:adjust") &&
    (parsed.data.ready_stock_qty > 0 ||
      parsed.data.preorder_enabled ||
      parsed.data.preorder_cap_qty !== null)
  ) {
    return {
      error: tAdmin(
        locale,
        "ต้องมีสิทธิ์จัดการสต็อก (ผู้จัดการร้าน หรือ เจ้าของร้าน) จึงจะกำหนดจำนวนสต็อกหรือพรีออเดอร์ได้ บัญชีทีมสินค้าสามารถสร้างตัวเลือกแบบสต็อก 0 เท่านั้น",
        "Inventory permission (`inventory:adjust`) is required to set stock quantity or pre-order caps. Create with 0 stock and ask a Store Manager or Owner to stock it."
      ),
    };
  }

  try {
    const priceSatang = parseThbToSatang(parsed.data.price_thb);
    const compareSatang = parsed.data.compare_at_thb
      ? parseThbToSatang(parsed.data.compare_at_thb)
      : null;

    await createVariantAdmin(admin.id, productId, {
      sku: parsed.data.sku,
      color_th: parsed.data.color_th,
      color_en: parsed.data.color_en,
      size: parsed.data.size,
      price_satang: priceSatang,
      compare_at_satang: compareSatang,
      ready_stock_qty: parsed.data.ready_stock_qty,
      preorder_enabled: parsed.data.preorder_enabled ? 1 : 0,
      preorder_cap_qty: parsed.data.preorder_cap_qty,
      preorder_eta_th: parsed.data.preorder_eta_th,
      preorder_eta_en: parsed.data.preorder_eta_en,
      preorder_terms_th: parsed.data.preorder_terms_th,
      preorder_terms_en: parsed.data.preorder_terms_en,
      is_active: parsed.data.is_active ? 1 : 0,
    });
  } catch (err) {
    return {
      error: localizeAdminError(
        locale,
        err instanceof Error ? err.message : "Failed to add variant"
      ),
    };
  }

  revalidatePath("/th/shop");
  revalidatePath("/en/shop");
  revalidatePath(`/admin/products/${productId}`);
  return {
    success: tAdmin(
      locale,
      "เพิ่มตัวเลือกสินค้าและบันทึกลง Audit Log เรียบร้อยแล้ว",
      "Variant created and recorded in audit log."
    ),
  };
}

export async function updateVariantQuickAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const locale = await getAdminLocale();
  let admin;
  try {
    admin = await requireAdminPermission("inventory:adjust");
  } catch {
    return {
      error: tAdmin(
        locale,
        "ไม่มีสิทธิ์ปรับสต็อกหรือราคา (ต้องใช้สิทธิ์ inventory:adjust)",
        "Unauthorized."
      ),
    };
  }

  const parsed = variantQuickUpdateSchema.safeParse({
    variant_id: formData.get("variant_id"),
    product_id: formData.get("product_id"),
    price_thb: formData.get("price_thb"),
    ready_stock_qty: formData.get("ready_stock_qty") ?? 0,
    preorder_enabled: formData.get("preorder_enabled") === "on",
    preorder_cap_qty: formData.get("preorder_cap_qty") ?? "",
    preorder_eta_th: formData.get("preorder_eta_th") ?? "",
    preorder_eta_en: formData.get("preorder_eta_en") ?? "",
    is_active: formData.get("is_active") === "on",
  });

  if (!parsed.success) {
    return {
      error: localizeAdminError(
        locale,
        parsed.error.issues[0]?.message ?? "Invalid variant update"
      ),
    };
  }

  try {
    const priceSatang = parseThbToSatang(parsed.data.price_thb);
    await updateVariantStockAndPriceAdmin(admin.id, parsed.data.variant_id, {
      price_satang: priceSatang,
      ready_stock_qty: parsed.data.ready_stock_qty,
      preorder_enabled: parsed.data.preorder_enabled ? 1 : 0,
      preorder_cap_qty: parsed.data.preorder_cap_qty,
      preorder_eta_th: parsed.data.preorder_eta_th,
      preorder_eta_en: parsed.data.preorder_eta_en,
      is_active: parsed.data.is_active ? 1 : 0,
    });
  } catch (err) {
    return {
      error: localizeAdminError(
        locale,
        err instanceof Error ? err.message : "Failed to update variant"
      ),
    };
  }

  revalidatePath("/th/shop");
  revalidatePath("/en/shop");
  revalidatePath(`/admin/products/${parsed.data.product_id}`);
  return {
    success: tAdmin(locale, "บันทึกตัวเลือกสินค้าเรียบร้อยแล้ว", "Variant saved and audited."),
  };
}

export async function updateShippingSettingsAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const locale = await getAdminLocale();
  let admin;
  try {
    admin = await requireAdminPermission("settings:payment_write");
  } catch {
    return {
      error: tAdmin(locale, "ไม่มีสิทธิ์แก้ไขการตั้งค่า (เฉพาะเจ้าของร้าน)", "Unauthorized."),
    };
  }

  const parsed = shippingSettingsSchema.safeParse({
    shipping_flat_rate_thb: formData.get("shipping_flat_rate_thb"),
  });
  if (!parsed.success) {
    return {
      error: localizeAdminError(locale, parsed.error.issues[0]?.message ?? "Invalid shipping rate"),
    };
  }

  try {
    const satang = parseShippingThbToSatang(parsed.data.shipping_flat_rate_thb);
    await updateShippingFlatRateAdmin(admin.id, satang);
  } catch (err) {
    return {
      error: localizeAdminError(
        locale,
        err instanceof Error ? err.message : "Failed to save shipping setting"
      ),
    };
  }

  revalidatePath("/admin/settings");
  return {
    success: tAdmin(
      locale,
      "บันทึกค่าจัดส่งเหมาจ่ายและจดลง Audit Log เรียบร้อยแล้ว",
      "Shipping flat rate saved and recorded in audit log."
    ),
  };
}

export async function savePaymentSettingsAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const locale = await getAdminLocale();
  let admin;
  try {
    admin = await requireAdminPermission("settings:payment_write");
  } catch {
    return {
      error: tAdmin(locale, "ไม่มีสิทธิ์แก้ไขข้อมูลการรับชำระเงิน (เฉพาะเจ้าของร้าน)", "Unauthorized."),
    };
  }

  const parsed = paymentSettingsSchema.safeParse({
    enabled: formData.get("enabled") === "on",
    bankName: formData.get("bank_name") ?? "",
    accountName: formData.get("account_name") ?? "",
    accountNumber: formData.get("account_number") ?? "",
    promptPayId: formData.get("promptpay_id") ?? "",
    instructionsTh: formData.get("instructions_th") ?? "",
    instructionsEn: formData.get("instructions_en") ?? "",
  });

  if (!parsed.success) {
    return {
      error: localizeAdminError(
        locale,
        parsed.error.issues[0]?.message ?? "Invalid payment settings"
      ),
    };
  }

  let qrFile: { bytes: Uint8Array; mime: string } | null = null;
  const rawQr = formData.get("qr_image");
  if (rawQr instanceof File && rawQr.size > 0) {
    qrFile = { bytes: new Uint8Array(await rawQr.arrayBuffer()), mime: rawQr.type };
  }

  try {
    await savePaymentInstructionsAdmin(admin.id, {
      ...parsed.data,
      qrFile,
      clearQr: formData.get("clear_qr") === "on",
    });
  } catch (err) {
    return {
      error: localizeAdminError(
        locale,
        err instanceof Error ? err.message : "Failed to save payment settings"
      ),
    };
  }

  revalidatePath("/admin/settings");
  return {
    success: tAdmin(
      locale,
      "บันทึกข้อมูลการรับชำระเงินและจดลง Audit Log เรียบร้อยแล้ว",
      "Payment settings saved and recorded in audit log."
    ),
  };
}

export async function reviewPaymentSubmissionAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const locale = await getAdminLocale();
  let admin;
  try {
    admin = await requireAdminPermission("payments:verify");
  } catch {
    return {
      error: tAdmin(locale, "ไม่มีสิทธิ์ตรวจสอบการชำระเงิน", "Unauthorized."),
    };
  }

  const parsed = paymentReviewSchema.safeParse({
    submissionId: formData.get("submission_id"),
    decision: formData.get("decision"),
    reviewNote: formData.get("review_note") ?? "",
  });

  if (!parsed.success) {
    return {
      error: localizeAdminError(
        locale,
        parsed.error.issues[0]?.message ?? "Invalid payment review input"
      ),
    };
  }

  try {
    const res = await reviewPaymentSubmissionAdmin(admin.id, parsed.data);
    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${res.orderId}`);
    const statusLabel = formatAdminPaymentStatus(locale, res.newPaymentStatus);
    return {
      success: tAdmin(
        locale,
        `อัปเดตสถานะการชำระเงินเป็น "${statusLabel}" และบันทึกใน Audit Log เรียบร้อยแล้ว`,
        `Payment status updated to ${statusLabel.toUpperCase()} and audited.`
      ),
    };
  } catch (err) {
    return {
      error: localizeAdminError(
        locale,
        err instanceof Error ? err.message : "Failed to update payment status"
      ),
    };
  }
}

export async function updateOrderFulfilmentAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const locale = await getAdminLocale();
  let admin;
  try {
    admin = await requireAdminPermission("fulfilment:update");
  } catch {
    return {
      error: tAdmin(locale, "ไม่มีสิทธิ์อัปเดตสถานะการจัดส่ง", "Unauthorized."),
    };
  }

  const parsed = fulfilmentUpdateSchema.safeParse({
    orderId: formData.get("order_id"),
    fulfilmentStatus: formData.get("fulfilment_status"),
  });
  if (!parsed.success) {
    return {
      error: tAdmin(locale, "สถานะการจัดส่งไม่ถูกต้อง", "Invalid fulfilment status."),
    };
  }

  try {
    await updateOrderFulfilmentAdmin(admin.id, parsed.data.orderId, parsed.data.fulfilmentStatus);
  } catch (err) {
    return {
      error: localizeAdminError(
        locale,
        err instanceof Error ? err.message : "Failed to update fulfilment status"
      ),
    };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${parsed.data.orderId}`);
  return {
    success: tAdmin(
      locale,
      "อัปเดตสถานะการจัดส่งและบันทึกใน Audit Log เรียบร้อยแล้ว",
      "Fulfilment status updated and audited."
    ),
  };
}

export async function addOrderShipmentAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const locale = await getAdminLocale();
  let admin;
  try {
    admin = await requireAdminPermission("fulfilment:update");
  } catch {
    return {
      error: tAdmin(locale, "ไม่มีสิทธิ์บันทึกเลขพัสดุ", "Unauthorized."),
    };
  }

  const parsed = addShipmentSchema.safeParse({
    orderId: formData.get("order_id"),
    carrierName: formData.get("carrier_name"),
    trackingNumber: formData.get("tracking_number"),
    notes: formData.get("notes") ?? "",
    markAsShipped: formData.get("mark_as_shipped") === "on",
  });

  if (!parsed.success) {
    return {
      error: localizeAdminError(
        locale,
        parsed.error.issues[0]?.message ?? "Invalid shipment details"
      ),
    };
  }

  try {
    await addOrderShipmentAdmin(admin.id, parsed.data);
  } catch (err) {
    return {
      error: localizeAdminError(
        locale,
        err instanceof Error ? err.message : "Failed to save shipment"
      ),
    };
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${parsed.data.orderId}`);
  return {
    success: tAdmin(
      locale,
      "บันทึกบริษัทขนส่งและเลขพัสดุเรียบร้อยแล้ว",
      "Carrier & tracking number saved and audited."
    ),
  };
}

export async function createStaffAdminAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const locale = await getAdminLocale();
  let admin;
  try {
    admin = await requireAdminPermission("admins:manage");
  } catch {
    return {
      error: tAdmin(
        locale,
        "เฉพาะเจ้าของร้าน (Owner) เท่านั้นที่สร้างบัญชีทีมงานได้",
        "Forbidden — Owner permission required."
      ),
    };
  }

  const parsed = adminSetupSchema.safeParse({
    email: formData.get("email"),
    display_name: formData.get("display_name"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return {
      error: localizeAdminError(
        locale,
        parsed.error.issues[0]?.message ?? "Invalid staff admin details"
      ),
    };
  }

  const roleRaw = String(formData.get("role_code") ?? "");
  if (!STAFF_ROLE_CODES.includes(roleRaw as AdminRoleCode)) {
    return { error: tAdmin(locale, "บทบาทผู้ดูแลไม่ถูกต้อง", "Invalid staff role.") };
  }

  try {
    await createStaffAdminUser(admin.id, {
      email: parsed.data.email,
      displayName: parsed.data.display_name,
      roleCode: roleRaw as AdminRoleCode,
      password: parsed.data.password,
    });
  } catch (err) {
    return {
      error: localizeAdminError(
        locale,
        err instanceof Error ? err.message : "Failed to create staff admin"
      ),
    };
  }

  revalidatePath("/admin/users");
  return {
    success: tAdmin(
      locale,
      "สร้างบัญชีผู้ดูแลระบบและบันทึกใน Audit Log เรียบร้อยแล้ว",
      "Staff admin account created and audited."
    ),
  };
}

export async function toggleAdminActiveAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const locale = await getAdminLocale();
  let admin;
  try {
    admin = await requireAdminPermission("admins:manage");
  } catch {
    return { error: tAdmin(locale, "ไม่มีสิทธิ์ดำเนินการ", "Forbidden.") };
  }

  const targetId = String(formData.get("target_admin_id") ?? "");
  const nextActive = String(formData.get("next_active") ?? "") === "1";

  try {
    await setAdminUserActiveStatus(admin.id, targetId, nextActive);
  } catch (err) {
    return {
      error: localizeAdminError(
        locale,
        err instanceof Error ? err.message : "Failed to update account status"
      ),
    };
  }

  revalidatePath("/admin/users");
  return {
    success: nextActive
      ? tAdmin(locale, "เปิดใช้งานบัญชีผู้ดูแลเรียบร้อยแล้ว", "Admin reactivated.")
      : tAdmin(
          locale,
          "ปิดใช้งานบัญชีและเพิกถอน Session ทั้งหมดเรียบร้อยแล้ว",
          "Admin deactivated and sessions revoked."
        ),
  };
}

export async function changeAdminRoleAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const locale = await getAdminLocale();
  let admin;
  try {
    admin = await requireAdminPermission("admins:manage");
  } catch {
    return { error: tAdmin(locale, "ไม่มีสิทธิ์ดำเนินการ", "Forbidden.") };
  }

  const targetId = String(formData.get("target_admin_id") ?? "");
  const roleRaw = String(formData.get("role_code") ?? "");
  if (!STAFF_ROLE_CODES.includes(roleRaw as AdminRoleCode)) {
    return { error: tAdmin(locale, "บทบาทไม่ถูกต้อง", "Invalid role.") };
  }

  try {
    await updateAdminUserRole(admin.id, targetId, roleRaw as AdminRoleCode);
  } catch (err) {
    return {
      error: localizeAdminError(
        locale,
        err instanceof Error ? err.message : "Failed to change role"
      ),
    };
  }

  revalidatePath("/admin/users");
  return {
    success: tAdmin(locale, "เปลี่ยนสิทธิ์และบันทึกลง Audit Log เรียบร้อยแล้ว", "Role updated and audited."),
  };
}

export interface ResetLinkActionState {
  error?: string;
  resetPath?: string;
  expiresAt?: string;
  customerEmail?: string;
}

export async function setAdminLocaleAction(formData: FormData): Promise<void> {
  const nextLocale = normalizeAdminLocale(String(formData.get("locale") ?? "th"));
  const store = await cookies();
  store.set(ADMIN_LOCALE_COOKIE, nextLocale, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 365 * 24 * 3600,
  });
  revalidatePath("/admin", "layout");
}

const adminStrongPasswordSchema = z
  .string()
  .min(12, "Password must be at least 12 characters")
  .max(128)
  .regex(/[A-Z]/, "Must include an uppercase letter")
  .regex(/[a-z]/, "Must include a lowercase letter")
  .regex(/[0-9]/, "Must include a number");

export async function changeOwnAdminPasswordAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const locale = await getAdminLocale();
  const admin = await getCurrentAdmin();
  if (!admin) {
    return {
      error: tAdmin(
        locale,
        "เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง",
        "Unauthorized — Please sign in again."
      ),
    };
  }

  const pwRate = consumeRateLimit(`admin-pw:${admin.id}`, 6, 15 * 60 * 1000);
  if (!pwRate.allowed) {
    return {
      error: tAdmin(
        locale,
        `มีการพยายามเปลี่ยนรหัสผ่านบ่อยเกินไป กรุณารออีก ${pwRate.retryAfterSec} วินาที`,
        `Too many password attempts. Please retry in ${pwRate.retryAfterSec} seconds.`
      ),
    };
  }

  const currentPassword = String(formData.get("current_password") ?? "");
  const newPassword = String(formData.get("new_password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");

  if (!currentPassword) {
    return {
      error: tAdmin(locale, "กรุณากรอกรหัสผ่านปัจจุบัน", "Current password is required."),
    };
  }
  const pwCheck = adminStrongPasswordSchema.safeParse(newPassword);
  if (!pwCheck.success) {
    return {
      error: localizeAdminError(locale, pwCheck.error.issues[0]?.message ?? "Weak password."),
    };
  }
  if (newPassword !== confirmPassword) {
    return {
      error: tAdmin(locale, "รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน", "New passwords do not match."),
    };
  }

  const currentToken = await getCurrentAdminSessionToken();
  const res = await changeOwnAdminPassword(
    admin.id,
    currentPassword,
    newPassword,
    currentToken
  );
  if (!res.ok) {
    return { error: localizeAdminError(locale, res.message) };
  }
  return {
    success: tAdmin(
      locale,
      "เปลี่ยนรหัสผ่านและออกจากระบบเครื่องอื่นเรียบร้อยแล้ว",
      "Password updated and other active sessions signed out."
    ),
  };
}

export async function resetStaffAdminPasswordAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const locale = await getAdminLocale();
  let owner;
  try {
    owner = await requireAdminPermission("admins:manage");
  } catch {
    return {
      error: tAdmin(
        locale,
        "เฉพาะเจ้าของร้าน (Owner) เท่านั้นที่รีเซ็ตรหัสผ่านทีมงานได้",
        "Forbidden — Owner permission required."
      ),
    };
  }

  const targetAdminId = String(formData.get("target_admin_id") ?? "").trim();
  const newPassword = String(formData.get("new_password") ?? "");
  if (!targetAdminId) {
    return { error: tAdmin(locale, "ไม่พบรหัสบัญชีเป้าหมาย", "Missing target admin ID.") };
  }
  const pwCheck = adminStrongPasswordSchema.safeParse(newPassword);
  if (!pwCheck.success) {
    return {
      error: localizeAdminError(locale, pwCheck.error.issues[0]?.message ?? "Weak password."),
    };
  }

  try {
    await resetStaffAdminPassword(owner.id, targetAdminId, newPassword);
  } catch (err) {
    return {
      error: localizeAdminError(
        locale,
        err instanceof Error ? err.message : "Failed to reset password."
      ),
    };
  }

  revalidatePath("/admin/users");
  return {
    success: tAdmin(
      locale,
      "รีเซ็ตรหัสผ่านและยกเลิกเซสชันเดิมของบัญชีดังกล่าวเรียบร้อยแล้ว",
      "Password reset and target sessions revoked."
    ),
  };
}

export async function updateAdminDisplayNameAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const locale = await getAdminLocale();
  let owner;
  try {
    owner = await requireAdminPermission("admins:manage");
  } catch {
    return {
      error: tAdmin(
        locale,
        "เฉพาะเจ้าของร้าน (Owner) เท่านั้นที่แก้ไขชื่อผู้ดูแลได้",
        "Forbidden — Owner permission required."
      ),
    };
  }

  const targetAdminId = String(formData.get("target_admin_id") ?? "").trim();
  const displayName = String(formData.get("display_name") ?? "").trim();
  if (!targetAdminId) {
    return { error: tAdmin(locale, "ไม่พบรหัสบัญชีเป้าหมาย", "Missing target admin ID.") };
  }
  if (displayName.length < 2 || displayName.length > 100) {
    return {
      error: tAdmin(
        locale,
        "ชื่อแสดงผลต้องมีความยาว 2–100 ตัวอักษร",
        "Display name must be 2–100 characters."
      ),
    };
  }

  try {
    await updateAdminUserDisplayName(owner.id, targetAdminId, displayName);
  } catch (err) {
    return {
      error: localizeAdminError(
        locale,
        err instanceof Error ? err.message : "Failed to update display name."
      ),
    };
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/admin/users");
  return {
    success: tAdmin(
      locale,
      "อัปเดตชื่อแสดงผลและบันทึกใน Audit Log เรียบร้อยแล้ว",
      "Display name updated and audited."
    ),
  };
}

export async function issueCustomerResetLinkAction(
  _prev: ResetLinkActionState,
  formData: FormData
): Promise<ResetLinkActionState> {
  const adminLocale = await getAdminLocale();
  let admin;
  try {
    admin = await requireAdminPermission("admins:manage");
  } catch {
    return {
      error: tAdmin(
        adminLocale,
        "เฉพาะเจ้าของร้าน (Owner) เท่านั้นที่ออกลิงก์รีเซ็ตรหัสผ่านลูกค้าได้",
        "Forbidden — Owner permission required."
      ),
    };
  }

  const customerId = String(formData.get("customer_id") ?? "").trim();
  const localeRaw = String(formData.get("locale") ?? "th");
  const locale = localeRaw === "en" ? "en" : "th";
  if (!customerId) {
    return { error: tAdmin(adminLocale, "ไม่พบรหัสลูกค้า", "Missing customer ID.") };
  }

  try {
    const res = await createCustomerPasswordResetLinkAdmin(admin.id, customerId);
    return {
      resetPath: `/${locale}/account/reset-password?token=${res.rawToken}`,
      expiresAt: res.expiresAt,
      customerEmail: res.customerEmail,
    };
  } catch (err) {
    return {
      error: localizeAdminError(
        adminLocale,
        err instanceof Error ? err.message : "Failed to generate reset link."
      ),
    };
  }
}

export async function updateStorefrontSettingsAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const locale = await getAdminLocale();
  let admin;
  try {
    admin = await requireAdminPermission("settings:payment_write");
  } catch {
    return {
      error: tAdmin(
        locale,
        "เฉพาะเจ้าของร้าน (Owner) เท่านั้นที่แก้ไขการตั้งค่าหน้าแรกและโซเชียลได้",
        "Forbidden — Only Owner Admin can modify homepage and social settings."
      ),
    };
  }

  try {
    await saveStorefrontSettingsAdmin(admin.id, {
      heroEyebrowTh: String(formData.get("hero_eyebrow_th") ?? ""),
      heroEyebrowEn: String(formData.get("hero_eyebrow_en") ?? ""),
      heroTitleTh: String(formData.get("hero_title_th") ?? ""),
      heroTitleEn: String(formData.get("hero_title_en") ?? ""),
      heroSubtitleTh: String(formData.get("hero_subtitle_th") ?? ""),
      heroSubtitleEn: String(formData.get("hero_subtitle_en") ?? ""),
      heroPrimaryCtaLabelTh: String(formData.get("hero_primary_cta_label_th") ?? ""),
      heroPrimaryCtaLabelEn: String(formData.get("hero_primary_cta_label_en") ?? ""),
      heroPrimaryCtaHref: String(formData.get("hero_primary_cta_href") ?? ""),
      heroSecondaryCtaLabelTh: String(formData.get("hero_secondary_cta_label_th") ?? ""),
      heroSecondaryCtaLabelEn: String(formData.get("hero_secondary_cta_label_en") ?? ""),
      heroSecondaryCtaHref: String(formData.get("hero_secondary_cta_href") ?? ""),
      heroImageUrl: String(formData.get("hero_image_url") ?? ""),
      heroOverlayOpacity: Number(formData.get("hero_overlay_opacity") ?? 55),
      instagramHandle: String(formData.get("instagram_handle") ?? ""),
      instagramUrl: String(formData.get("instagram_url") ?? ""),
      lineHandle: String(formData.get("line_handle") ?? ""),
      lineUrl: String(formData.get("line_url") ?? ""),
      tiktokHandle: String(formData.get("tiktok_handle") ?? ""),
      tiktokUrl: String(formData.get("tiktok_url") ?? ""),
      facebookHandle: String(formData.get("facebook_handle") ?? ""),
      facebookUrl: String(formData.get("facebook_url") ?? ""),
      contactEmail: String(formData.get("contact_email") ?? ""),
    });
  } catch (err) {
    return {
      error: localizeAdminError(
        locale,
        err instanceof Error ? err.message : "Failed to save storefront settings"
      ),
    };
  }

  revalidatePath("/th");
  revalidatePath("/en");
  revalidatePath("/th/shop");
  revalidatePath("/en/shop");
  revalidatePath("/admin/settings");
  revalidatePath("/admin");
  return {
    success: tAdmin(
      locale,
      "บันทึกการตั้งค่าหน้าแรก (Hero Banner) และลิงก์โซเชียลเรียบร้อยแล้ว",
      "Homepage Hero Banner and social links saved and audited."
    ),
  };
}
