/**
 * Strips any trailing "| SOWESS BKK" suffix so Next.js metadata `template: "%s | SOWESS BKK"`
 * never produces duplicate brand suffixes in `<title>`.
 */
export function normalizePageTitle(rawTitle: string): string {
  return rawTitle.replace(/\s*\|\s*SOWESS BKK\s*$/i, "").trim();
}

export function getPublicSiteOrigin(): string {
  const configured = process.env.APP_BASE_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, "");
  }
  return "http://localhost:3000";
}
