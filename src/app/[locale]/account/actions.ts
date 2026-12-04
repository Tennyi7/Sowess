"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  authenticateCustomer,
  changeCustomerPassword,
  consumeCustomerPasswordResetToken,
  deleteCustomerAccountPdpa,
  getCurrentCustomerSessionToken,
  registerCustomer,
  requireCustomerSession,
  revokeCurrentCustomerSession,
  setCustomerSessionCookie,
} from "@/lib/auth/customer-auth";
import {
  createCustomerAddress,
  deleteCustomerAddress,
  setDefaultCustomerAddress,
  updateCustomerAddress,
  updateCustomerProfile,
} from "@/lib/db/customers";
import { clearRateLimitKey, consumeRateLimit } from "@/lib/security/rate-limit";
import {
  customerAddressSchema,
  customerChangePasswordSchema,
  customerDeleteAccountSchema,
  customerLoginSchema,
  customerProfileSchema,
  customerRegisterSchema,
  customerResetPasswordSchema,
} from "@/lib/validation/customer";
import type { Locale } from "@/lib/i18n";

export interface CustomerActionState {
  error?: string;
  success?: string;
}

function getSafeNextPath(rawNext: FormDataEntryValue | null, locale: Locale): string {
  const value = String(rawNext ?? "").trim();
  if (
    value.startsWith(`/${locale}/`) &&
    !value.startsWith("//") &&
    !value.includes("://")
  ) {
    return value;
  }
  return `/${locale}/account`;
}

async function getCustomerActionClientIp(): Promise<string> {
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

function localizeCustomerError(locale: Locale, raw: string): string {
  if (locale !== "th") return raw;
  const msg = raw.trim();
  if (/valid email/i.test(msg)) return "กรุณากรอกอีเมลให้ถูกต้อง";
  if (/full name/i.test(msg)) return "กรุณากรอกชื่อ-นามสกุล (อย่างน้อย 2 ตัวอักษร)";
  if (/valid phone/i.test(msg)) return "กรุณากรอกเบอร์โทรศัพท์ที่ถูกต้อง (8–20 หลัก)";
  if (/at least 12 characters/i.test(msg)) return "รหัสผ่านต้องยาวอย่างน้อย 12 ตัวอักษร";
  if (/too long/i.test(msg)) return "รหัสผ่านยาวเกินกำหนด";
  if (/uppercase letter/i.test(msg)) return "รหัสผ่านต้องมีตัวพิมพ์ใหญ่อย่างน้อย 1 ตัว";
  if (/lowercase letter/i.test(msg)) return "รหัสผ่านต้องมีตัวพิมพ์เล็กอย่างน้อย 1 ตัว";
  if (/one number/i.test(msg)) return "รหัสผ่านต้องมีตัวเลขอย่างน้อย 1 ตัว";
  if (/Passwords do not match|New passwords do not match/i.test(msg)) return "รหัสผ่านไม่ตรงกัน";
  if (/Privacy Policy \(PDPA\)/i.test(msg)) return "กรุณายืนยันว่าได้อ่านนโยบายความเป็นส่วนตัว (PDPA)";
  if (/already exists/i.test(msg)) return "อีเมลนี้ถูกสมัครสมาชิกไว้แล้ว กรุณาเข้าสู่ระบบแทน";
  if (/enter your password/i.test(msg)) return "กรุณากรอกรหัสผ่าน";
  if (/Current password is required/i.test(msg)) return "กรุณากรอกรหัสผ่านปัจจุบัน";
  if (/Current password is incorrect/i.test(msg)) return "รหัสผ่านปัจจุบันไม่ถูกต้อง";
  if (/Address label is required/i.test(msg)) return "กรุณาระบุชื่อเรียกที่อยู่ (เช่น บ้าน / ที่ทำงาน)";
  if (/Recipient name is required/i.test(msg)) return "กรุณากรอกชื่อผู้รับ";
  if (/Street address is required/i.test(msg)) return "กรุณากรอกที่อยู่จัดส่ง";
  if (/Subdistrict is required/i.test(msg)) return "กรุณากรอกแขวง / ตำบล";
  if (/District is required/i.test(msg)) return "กรุณากรอกเขต / อำเภอ";
  if (/Province is required/i.test(msg)) return "กรุณากรอกจังหวัด";
  if (/Postal code must be 5 digits/i.test(msg)) return "รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก";
  if (/Invalid password reset link|expired or has already been used/i.test(msg))
    return "ลิงก์รีเซ็ตรหัสผ่านไม่ถูกต้อง หมดอายุ หรือถูกใช้งานไปแล้ว กรุณาติดต่อ @sowess.bkk เพื่อขอลิงก์ใหม่";
  if (/type DELETE/i.test(msg)) return "กรุณาพิมพ์คำว่า DELETE เพื่อยืนยันการลบบัญชีถาวร";
  if (/current password to confirm/i.test(msg)) return "กรุณากรอกรหัสผ่านปัจจุบันเพื่อยืนยัน";
  return msg;
}

function tCust(locale: Locale, th: string, en: string): string {
  return locale === "th" ? th : en;
}

export async function customerRegisterAction(
  locale: Locale,
  _prev: CustomerActionState,
  formData: FormData
): Promise<CustomerActionState> {
  const parsed = customerRegisterSchema.safeParse({
    email: formData.get("email"),
    full_name: formData.get("full_name"),
    phone: formData.get("phone") ?? "",
    password: formData.get("password"),
    confirm_password: formData.get("confirm_password"),
    accept_pdpa: formData.get("accept_pdpa") === "on",
  });

  if (!parsed.success) {
    return {
      error: localizeCustomerError(
        locale,
        parsed.error.issues[0]?.message ?? "Invalid registration details."
      ),
    };
  }

  const ip = await getCustomerActionClientIp();
  const rate = consumeRateLimit(
    `cust-register:${ip}:${parsed.data.email.toLowerCase()}`,
    8,
    15 * 60 * 1000
  );
  if (!rate.allowed) {
    return {
      error: tCust(
        locale,
        `มีการพยายามสมัครสมาชิกบ่อยเกินไป กรุณาลองใหม่ในอีก ${rate.retryAfterSec} วินาที`,
        `Too many registration attempts. Please try again in ${rate.retryAfterSec} seconds.`
      ),
    };
  }

  const res = await registerCustomer({
    email: parsed.data.email,
    fullName: parsed.data.full_name,
    phone: parsed.data.phone,
    password: parsed.data.password,
  });

  if (!res.ok) {
    return { error: localizeCustomerError(locale, res.message) };
  }

  await setCustomerSessionCookie(res.sessionToken);
  revalidatePath(`/${locale}`, "layout");
  redirect(getSafeNextPath(formData.get("next"), locale));
}

export async function customerLoginAction(
  locale: Locale,
  _prev: CustomerActionState,
  formData: FormData
): Promise<CustomerActionState> {
  const parsed = customerLoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error: localizeCustomerError(
        locale,
        parsed.error.issues[0]?.message ?? "Invalid email or password."
      ),
    };
  }

  const ip = await getCustomerActionClientIp();
  const ipRate = consumeRateLimit(`cust-login-ip:${ip}`, 25, 15 * 60 * 1000);
  if (!ipRate.allowed) {
    return {
      error: tCust(
        locale,
        `มีการพยายามเข้าสู่ระบบบ่อยเกินไป กรุณารออีก ${ipRate.retryAfterSec} วินาที`,
        `Too many sign-in attempts. Please retry in ${ipRate.retryAfterSec} seconds.`
      ),
    };
  }

  const loginRateKey = `cust-login:${ip}:${parsed.data.email.toLowerCase()}`;
  const rate = consumeRateLimit(loginRateKey, 8, 15 * 60 * 1000);
  if (!rate.allowed) {
    return {
      error: tCust(
        locale,
        `มีการพยายามเข้าสู่ระบบบ่อยเกินไป กรุณารออีก ${rate.retryAfterSec} วินาที`,
        `Too many sign-in attempts. Please retry in ${rate.retryAfterSec} seconds.`
      ),
    };
  }

  const auth = await authenticateCustomer(parsed.data.email, parsed.data.password);
  if (!auth) {
    return {
      error: tCust(locale, "อีเมลหรือรหัสผ่านไม่ถูกต้อง", "Invalid email or password."),
    };
  }

  clearRateLimitKey(loginRateKey);
  await setCustomerSessionCookie(auth.sessionToken);
  revalidatePath(`/${locale}`, "layout");
  redirect(getSafeNextPath(formData.get("next"), locale));
}

export async function customerLogoutAction(locale: Locale): Promise<void> {
  await revokeCurrentCustomerSession();
  revalidatePath(`/${locale}`, "layout");
  redirect(`/${locale}`);
}

export async function updateCustomerProfileAction(
  locale: Locale,
  _prev: CustomerActionState,
  formData: FormData
): Promise<CustomerActionState> {
  let customer;
  try {
    customer = await requireCustomerSession();
  } catch {
    return {
      error: tCust(locale, "กรุณาเข้าสู่ระบบใหม่อีกครั้ง", "Please sign in again to continue."),
    };
  }

  const parsed = customerProfileSchema.safeParse({
    full_name: formData.get("full_name"),
    phone: formData.get("phone") ?? "",
  });
  if (!parsed.success) {
    return {
      error: localizeCustomerError(
        locale,
        parsed.error.issues[0]?.message ?? "Invalid profile data."
      ),
    };
  }

  const updated = await updateCustomerProfile(customer.id, {
    fullName: parsed.data.full_name,
    phone: parsed.data.phone,
  });
  if (!updated) {
    return {
      error: tCust(locale, "ไม่สามารถอัปเดตข้อมูลส่วนตัวได้", "Unable to update profile."),
    };
  }

  revalidatePath(`/${locale}/account`);
  revalidatePath(`/${locale}/checkout`);
  revalidatePath(`/${locale}`, "layout");
  return {
    success:
      locale === "th"
        ? "บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว"
        : "Profile updated successfully.",
  };
}

export async function addCustomerAddressAction(
  locale: Locale,
  _prev: CustomerActionState,
  formData: FormData
): Promise<CustomerActionState> {
  let customer;
  try {
    customer = await requireCustomerSession();
  } catch {
    return {
      error: tCust(locale, "กรุณาเข้าสู่ระบบใหม่อีกครั้ง", "Please sign in again to continue."),
    };
  }

  const parsed = customerAddressSchema.safeParse({
    label: formData.get("label") ?? (locale === "th" ? "บ้าน" : "Home"),
    recipient_name: formData.get("recipient_name"),
    phone: formData.get("phone"),
    address_line: formData.get("address_line"),
    subdistrict: formData.get("subdistrict"),
    district: formData.get("district"),
    province: formData.get("province"),
    postal_code: formData.get("postal_code"),
    is_default: formData.get("is_default") === "on",
  });
  if (!parsed.success) {
    return {
      error: localizeCustomerError(
        locale,
        parsed.error.issues[0]?.message ?? "Invalid shipping address."
      ),
    };
  }

  await createCustomerAddress(customer.id, parsed.data);
  revalidatePath(`/${locale}/account`);
  revalidatePath(`/${locale}/checkout`);
  return {
    success:
      locale === "th"
        ? "บันทึกที่อยู่จัดส่งเรียบร้อยแล้ว"
        : "Shipping address saved.",
  };
}

export async function updateCustomerAddressAction(
  locale: Locale,
  _prev: CustomerActionState,
  formData: FormData
): Promise<CustomerActionState> {
  let customer;
  try {
    customer = await requireCustomerSession();
  } catch {
    return {
      error: tCust(locale, "กรุณาเข้าสู่ระบบใหม่อีกครั้ง", "Please sign in again to continue."),
    };
  }

  const addressId = String(formData.get("address_id") ?? "").trim();
  if (!addressId) {
    return { error: tCust(locale, "ไม่พบรหัสที่อยู่", "Missing address ID.") };
  }

  const parsed = customerAddressSchema.safeParse({
    label: formData.get("label") ?? (locale === "th" ? "บ้าน" : "Home"),
    recipient_name: formData.get("recipient_name"),
    phone: formData.get("phone"),
    address_line: formData.get("address_line"),
    subdistrict: formData.get("subdistrict"),
    district: formData.get("district"),
    province: formData.get("province"),
    postal_code: formData.get("postal_code"),
    is_default: formData.get("is_default") === "on",
  });
  if (!parsed.success) {
    return {
      error: localizeCustomerError(
        locale,
        parsed.error.issues[0]?.message ?? "Invalid shipping address."
      ),
    };
  }

  const updated = await updateCustomerAddress(customer.id, addressId, parsed.data);
  if (!updated) {
    return { error: tCust(locale, "ไม่พบที่อยู่จัดส่งที่ต้องการแก้ไข", "Address not found.") };
  }

  revalidatePath(`/${locale}/account`);
  revalidatePath(`/${locale}/checkout`);
  return {
    success:
      locale === "th"
        ? "อัปเดตที่อยู่จัดส่งเรียบร้อยแล้ว"
        : "Shipping address updated.",
  };
}

export async function setDefaultCustomerAddressAction(
  locale: Locale,
  formData: FormData
): Promise<void> {
  let customer;
  try {
    customer = await requireCustomerSession();
  } catch {
    redirect(`/${locale}/account/login`);
  }
  const addressId = String(formData.get("address_id") ?? "");
  if (!addressId) return;
  await setDefaultCustomerAddress(customer.id, addressId);
  revalidatePath(`/${locale}/account`);
  revalidatePath(`/${locale}/checkout`);
}

export async function deleteCustomerAddressAction(
  locale: Locale,
  formData: FormData
): Promise<void> {
  let customer;
  try {
    customer = await requireCustomerSession();
  } catch {
    redirect(`/${locale}/account/login`);
  }
  const addressId = String(formData.get("address_id") ?? "");
  if (!addressId) return;
  await deleteCustomerAddress(customer.id, addressId);
  revalidatePath(`/${locale}/account`);
  revalidatePath(`/${locale}/checkout`);
}

export async function changeCustomerPasswordAction(
  locale: Locale,
  _prev: CustomerActionState,
  formData: FormData
): Promise<CustomerActionState> {
  let customer;
  try {
    customer = await requireCustomerSession();
  } catch {
    return {
      error: tCust(locale, "กรุณาเข้าสู่ระบบใหม่อีกครั้ง", "Please sign in again to continue."),
    };
  }

  const rate = consumeRateLimit(`cust-pw:${customer.id}`, 6, 15 * 60 * 1000);
  if (!rate.allowed) {
    return {
      error: tCust(
        locale,
        `มีการพยายามเปลี่ยนรหัสผ่านบ่อยเกินไป กรุณารออีก ${rate.retryAfterSec} วินาที`,
        `Too many password attempts. Please retry in ${rate.retryAfterSec} seconds.`
      ),
    };
  }

  const parsed = customerChangePasswordSchema.safeParse({
    current_password: formData.get("current_password"),
    new_password: formData.get("new_password"),
    confirm_password: formData.get("confirm_password"),
  });
  if (!parsed.success) {
    return {
      error: localizeCustomerError(
        locale,
        parsed.error.issues[0]?.message ?? "Invalid password input."
      ),
    };
  }

  const currentToken = await getCurrentCustomerSessionToken();
  const res = await changeCustomerPassword(
    customer.id,
    parsed.data.current_password,
    parsed.data.new_password,
    currentToken
  );

  if (!res.ok) {
    return { error: localizeCustomerError(locale, res.message) };
  }

  return {
    success:
      locale === "th"
        ? "เปลี่ยนรหัสผ่านเรียบร้อยแล้ว และออกจากระบบในอุปกรณ์อื่นทั้งหมดแล้ว"
        : "Password updated and all other active sessions have been signed out.",
  };
}

export async function resetCustomerPasswordAction(
  locale: Locale,
  _prev: CustomerActionState,
  formData: FormData
): Promise<CustomerActionState> {
  const parsed = customerResetPasswordSchema.safeParse({
    token: formData.get("token"),
    new_password: formData.get("new_password"),
    confirm_password: formData.get("confirm_password"),
  });
  if (!parsed.success) {
    return {
      error: localizeCustomerError(
        locale,
        parsed.error.issues[0]?.message ?? "Invalid password reset submission."
      ),
    };
  }

  const ip = await getCustomerActionClientIp();
  const rate = consumeRateLimit(`cust-reset:${ip}`, 6, 15 * 60 * 1000);
  if (!rate.allowed) {
    return {
      error: tCust(
        locale,
        `มีการลองบ่อยเกินไป กรุณารออีก ${rate.retryAfterSec} วินาที`,
        `Too many attempts. Please retry in ${rate.retryAfterSec} seconds.`
      ),
    };
  }

  const res = await consumeCustomerPasswordResetToken(
    parsed.data.token,
    parsed.data.new_password
  );
  if (!res.ok) {
    return { error: localizeCustomerError(locale, res.message) };
  }

  return {
    success:
      locale === "th"
        ? "ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว คุณสามารถเข้าสู่ระบบด้วยรหัสผ่านใหม่ได้ทันที"
        : "Your password has been updated. You may now sign in with your new password.",
  };
}

export async function deleteCustomerAccountAction(
  locale: Locale,
  _prev: CustomerActionState,
  formData: FormData
): Promise<CustomerActionState> {
  let customer;
  try {
    customer = await requireCustomerSession();
  } catch {
    return {
      error: tCust(locale, "กรุณาเข้าสู่ระบบใหม่อีกครั้ง", "Please sign in again to continue."),
    };
  }

  const delRate = consumeRateLimit(`cust-del:${customer.id}`, 6, 15 * 60 * 1000);
  if (!delRate.allowed) {
    return {
      error: tCust(
        locale,
        `มีการลองบ่อยเกินไป กรุณารออีก ${delRate.retryAfterSec} วินาที`,
        `Too many attempts. Please retry in ${delRate.retryAfterSec} seconds.`
      ),
    };
  }

  const parsed = customerDeleteAccountSchema.safeParse({
    current_password: formData.get("current_password"),
    confirm_phrase: formData.get("confirm_phrase"),
  });
  if (!parsed.success) {
    return {
      error: localizeCustomerError(
        locale,
        parsed.error.issues[0]?.message ?? "Invalid confirmation."
      ),
    };
  }

  const res = await deleteCustomerAccountPdpa(customer.id, parsed.data.current_password);
  if (!res.ok) {
    return { error: localizeCustomerError(locale, res.message) };
  }

  await revokeCurrentCustomerSession();
  revalidatePath(`/${locale}`, "layout");
  redirect(`/${locale}`);
}
