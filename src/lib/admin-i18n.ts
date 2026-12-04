import { cookies } from "next/headers";
import {
  ADMIN_LOCALE_COOKIE,
  normalizeAdminLocale,
  type AdminLocale,
} from "@/lib/admin-i18n-shared";

export * from "@/lib/admin-i18n-shared";

/**
 * Reads the persisted admin UI language preference (defaults to Thai `"th"`).
 * Server-only (uses `next/headers`); Client Components should import from `@/lib/admin-i18n-shared`.
 */
export async function getAdminLocale(): Promise<AdminLocale> {
  try {
    const store = await cookies();
    return normalizeAdminLocale(store.get(ADMIN_LOCALE_COOKIE)?.value);
  } catch {
    return "th";
  }
}
