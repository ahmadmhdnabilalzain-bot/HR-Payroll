import type { PageLanguage } from "./types";

/**
 * The language of the page the form was sent from: Arabic pages live under
 * /ar, English pages at the root. No Referer means the language is unknown.
 */
export function pageLanguage(request: Request): PageLanguage {
  const referer = request.headers.get("referer");
  if (referer === null) return "unknown";
  try {
    const { pathname } = new URL(referer);
    return pathname === "/ar" || pathname.startsWith("/ar/") ? "ar" : "en";
  } catch {
    return "unknown";
  }
}
