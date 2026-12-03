/**
 * Runtime environment flags for safe transition between Staging Preview and Production Go-Live.
 * Both default to staging-safe values (`true`) until the owner explicitly disables them at Go-Live.
 */
export function isStagingBannerEnabled(): boolean {
  return process.env.SHOW_STAGING_BANNER?.trim().toLowerCase() !== "false";
}

export function isSyntheticOrdersEnabled(): boolean {
  return process.env.IS_SYNTHETIC_ORDERS?.trim().toLowerCase() !== "false";
}

/**
 * When true (set ONLY by CI/CD after `wrangler d1 execute` applies schema),
 * skips redundant cold-start DDL migration statements on Cloudflare Workers D1.
 */
export function shouldSkipRuntimeD1Migration(): boolean {
  return process.env.SKIP_RUNTIME_D1_MIGRATION?.trim().toLowerCase() === "true";
}
