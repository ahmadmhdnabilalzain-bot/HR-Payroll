import type { APIRoute } from "astro";
import { ORIGIN, PATHS, SECURITY_EXPIRES } from "../../lib/site";

/** RFC 9116. Reports come through the form: no address is published. */
export const securityText = (): string =>
  [
    `Contact: ${ORIGIN}${PATHS.home.en}#contact`,
    `Expires: ${SECURITY_EXPIRES}`,
    "Preferred-Languages: en, ar",
    `Canonical: ${ORIGIN}/.well-known/security.txt`,
    "",
  ].join("\n");

export const GET: APIRoute = () =>
  new Response(securityText(), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
