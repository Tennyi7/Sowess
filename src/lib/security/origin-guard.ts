/**
 * Basic CSRF Same-Origin guard for mutating API endpoints.
 * When an Origin header is sent by a browser, verifies it matches the request's Host.
 */
export function isAllowedSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) {
    // Non-browser API/CLI calls or same-origin requests without Origin header
    return true;
  }
  const host = request.headers.get("host");
  if (!host) return false;
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}
