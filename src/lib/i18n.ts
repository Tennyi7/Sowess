import { EN } from "@/lib/i18n-en";
import { TH } from "@/lib/i18n-th";
import type { Dictionary, Locale } from "@/lib/i18n-types";

export { SUPPORTED_LOCALES, type Dictionary, type Locale } from "@/lib/i18n-types";

export function isLocale(value: string): value is Locale {
  return value === "th" || value === "en";
}

export function switchLocalePath(pathname: string, targetLocale: Locale): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length > 0 && isLocale(segments[0])) {
    segments[0] = targetLocale;
    return `/${segments.join("/")}`;
  }
  return `/${targetLocale}${pathname.startsWith("/") ? pathname : `/${pathname}`}`;
}

export const BRAND_NAME = "SOWESS BKK";
export const BRAND_SLOGAN = "Sow the thought. Wear the truth.";

export function getDictionary(locale: Locale): Dictionary {
  return locale === "th" ? TH : EN;
}
