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
