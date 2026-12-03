/**
 * CSRF Same-Origin guard for mutating API endpoints.
 * Checks Sec-Fetch-Site, Origin (scheme + host), and Referer fallback when Origin is absent.
 */
export function isAllowedSameOrigin(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site")?.toLowerCase();
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return false;
  }

  const host = request.headers.get("host");
  const expectedProto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase() ||
    (() => {
      try {
        return new URL(request.url).protocol.replace(":", "").toLowerCase();
      } catch {
        return "";
      }
    })();

  const origin = request.headers.get("origin");
  if (origin) {
    if (!host) return false;
    try {
      const parsedOrigin = new URL(origin);
      const hostMatches = parsedOrigin.host.toLowerCase() === host.toLowerCase();
      if (!hostMatches) return false;
      if (expectedProto && parsedOrigin.protocol.replace(":", "").toLowerCase() !== expectedProto) {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    if (!host) return false;
    try {
      const parsedRef = new URL(referer);
      return parsedRef.host.toLowerCase() === host.toLowerCase();
    } catch {
      return false;
    }
  }

  // Non-browser API/CLI calls without Origin/Referer/Sec-Fetch-Site
  return true;
}
