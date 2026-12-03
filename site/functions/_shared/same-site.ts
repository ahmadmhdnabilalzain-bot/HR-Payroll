import address from "../../origin.json";

/**
 * The origins a browser may post the form from: the site's main address
 * (origin.json), the names that redirect to it, and the host's preview.
 * A request's own origin is always allowed, which covers local runs and
 * per-deployment preview addresses.
 */
export const ALLOWED_ORIGINS: readonly string[] = [
  address.origin,
  "https://www.mubinflow.ae",
  "https://mubinflow.com",
  "https://www.mubinflow.com",
  "https://mubinflow.pages.dev",
];

/**
 * False for a cross-site browser request. Browsers send Origin on every
 * cross-site POST and Sec-Fetch-Site on every request; a client that sends
 * neither is not a browser being used against a visitor.
 */
export function fromThisSite(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (origin !== null) {
    const own = new URL(request.url).origin;
    if (origin !== own && !ALLOWED_ORIGINS.includes(origin)) return false;
  }
  const site = request.headers.get("sec-fetch-site");
  return site === null || site === "same-origin" || site === "none";
}
