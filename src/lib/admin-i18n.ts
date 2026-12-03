import { cookies } from "next/headers";

export const ADMIN_LOCALE_COOKIE = "sowess_admin_locale";
export type AdminLocale = "th" | "en";

export function normalizeAdminLocale(raw?: string | null): AdminLocale {
  return raw === "en" ? "en" : "th";
}

/**
 * Reads the persisted admin UI language preference (defaults to Thai `"th"`).
 */
export async function getAdminLocale(): Promise<AdminLocale> {
  try {
    const store = await cookies();
    return normalizeAdminLocale(store.get(ADMIN_LOCALE_COOKIE)?.value);
  } catch {
    return "th";
  }
}

export function tAdmin(locale: AdminLocale, th: string, en: string): string {
  return locale === "th" ? th : en;
}

export function formatAdminRoleLabel(locale: AdminLocale, roleCode: string): string {
  if (locale !== "th") return roleCode;
  const map: Record<string, string> = {
    owner: "เจ้าของร้าน (Owner)",
    store_manager: "ผู้จัดการร้าน (Store Manager)",
    order_fulfilment: "ทีมจัดส่ง (Order Fulfilment)",
    catalogue_editor: "ทีมสินค้า (Catalogue Editor)",
  };
  return map[roleCode] ?? roleCode;
}
