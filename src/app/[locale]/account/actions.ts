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
    return { error: parsed.error.issues[0]?.message ?? "Invalid registration details." };
  }

  const ip = await getCustomerActionClientIp();
  const rate = consumeRateLimit(
    `cust-register:${ip}:${parsed.data.email.toLowerCase()}`,
    8,
    15 * 60 * 1000
  );
  if (!rate.allowed) {
    return {
      error: `Too many registration attempts. Please try again in ${rate.retryAfterSec} seconds.`,
    };
  }

  const res = await registerCustomer({
    email: parsed.data.email,
    fullName: parsed.data.full_name,
    phone: parsed.data.phone,
    password: parsed.data.password,
  });

  if (!res.ok) {
    return { error: res.message };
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
    return { error: parsed.error.issues[0]?.message ?? "Invalid email or password." };
  }

  const ip = await getCustomerActionClientIp();
  const ipRate = consumeRateLimit(`cust-login-ip:${ip}`, 25, 15 * 60 * 1000);
  if (!ipRate.allowed) {
    return {
      error: `Too many sign-in attempts. Please retry in ${ipRate.retryAfterSec} seconds.`,
    };
  }

  const loginRateKey = `cust-login:${ip}:${parsed.data.email.toLowerCase()}`;
  const rate = consumeRateLimit(loginRateKey, 8, 15 * 60 * 1000);
  if (!rate.allowed) {
    return {
      error: `Too many sign-in attempts. Please retry in ${rate.retryAfterSec} seconds.`,
    };
  }

  const auth = await authenticateCustomer(parsed.data.email, parsed.data.password);
  if (!auth) {
    return { error: "Invalid email or password." };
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
    return { error: "Please sign in again to continue." };
  }

  const parsed = customerProfileSchema.safeParse({
    full_name: formData.get("full_name"),
    phone: formData.get("phone") ?? "",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid profile data." };
  }

  const updated = await updateCustomerProfile(customer.id, {
    fullName: parsed.data.full_name,
    phone: parsed.data.phone,
  });
  if (!updated) {
    return { error: "Unable to update profile." };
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
    return { error: "Please sign in again to continue." };
  }

  const parsed = customerAddressSchema.safeParse({
    label: formData.get("label") ?? "Home",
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
    return { error: parsed.error.issues[0]?.message ?? "Invalid shipping address." };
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
    return { error: "Please sign in again to continue." };
  }

  const addressId = String(formData.get("address_id") ?? "").trim();
  if (!addressId) {
    return { error: "Missing address ID." };
  }

  const parsed = customerAddressSchema.safeParse({
    label: formData.get("label") ?? "Home",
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
    return { error: parsed.error.issues[0]?.message ?? "Invalid shipping address." };
  }

  const updated = await updateCustomerAddress(customer.id, addressId, parsed.data);
  if (!updated) {
    return { error: "Address not found." };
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
    return { error: "Please sign in again to continue." };
  }

  const rate = consumeRateLimit(`cust-pw:${customer.id}`, 6, 15 * 60 * 1000);
  if (!rate.allowed) {
    return {
      error: `Too many password attempts. Please retry in ${rate.retryAfterSec} seconds.`,
    };
  }

  const parsed = customerChangePasswordSchema.safeParse({
    current_password: formData.get("current_password"),
    new_password: formData.get("new_password"),
    confirm_password: formData.get("confirm_password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid password input." };
  }

  const currentToken = await getCurrentCustomerSessionToken();
  const res = await changeCustomerPassword(
    customer.id,
    parsed.data.current_password,
    parsed.data.new_password,
    currentToken
  );

  if (!res.ok) {
    return { error: res.message };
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
    return { error: parsed.error.issues[0]?.message ?? "Invalid password reset submission." };
  }

  const ip = await getCustomerActionClientIp();
  const rate = consumeRateLimit(`cust-reset:${ip}`, 6, 15 * 60 * 1000);
  if (!rate.allowed) {
    return {
      error: `Too many attempts. Please retry in ${rate.retryAfterSec} seconds.`,
    };
  }

  const res = await consumeCustomerPasswordResetToken(
    parsed.data.token,
    parsed.data.new_password
  );
  if (!res.ok) {
    return { error: res.message };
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
    return { error: "Please sign in again to continue." };
  }

  const delRate = consumeRateLimit(`cust-del:${customer.id}`, 6, 15 * 60 * 1000);
  if (!delRate.allowed) {
    return {
      error: `Too many attempts. Please retry in ${delRate.retryAfterSec} seconds.`,
    };
  }

  const parsed = customerDeleteAccountSchema.safeParse({
    current_password: formData.get("current_password"),
    confirm_phrase: formData.get("confirm_phrase"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid confirmation." };
  }

  const res = await deleteCustomerAccountPdpa(customer.id, parsed.data.current_password);
  if (!res.ok) {
    return { error: res.message };
  }

  await revokeCurrentCustomerSession();
  revalidatePath(`/${locale}`, "layout");
  redirect(`/${locale}`);
}
