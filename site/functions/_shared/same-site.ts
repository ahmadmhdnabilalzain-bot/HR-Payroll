import address from "../../origin.json";

/**
 * The origins a browser may post the form from: the site's main address
 * (origin.json), the names that redirect to it, and the host's preview.
 * A request's own origin is always allowed, which covers local runs and
 * per-deployment preview addresses.
 */
const ALLOWED_ORIGINS: readonly string[] = [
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
export function fromThisSite(request: Request, formPost = false): boolean {
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  const originOk =
    origin !== null &&
    (origin === new URL(request.url).origin || ALLOWED_ORIGINS.includes(origin));
  if (origin !== null && !originOk) return false;
  if (site !== null && site !== "same-origin" && site !== "none") return false;
  // A form-encoded post needs no preflight, so another website can make a
  // browser send one. It must therefore PROVE where it came from: an
  // allowed Origin, or Sec-Fetch-Site: same-origin. Neither means refused.
  if (formPost) return originOk || site === "same-origin";
  return true;
}
