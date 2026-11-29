import type { MiddlewareHandler } from "hono";

/**
 * Headers for every API answer (JSON, errors, 404s, downloads). The
 * API serves data, never pages: nothing is cached, nothing is
 * sniffed, nothing may be framed or rendered, and no browser feature
 * is offered. A handler that sets one of these itself keeps its own
 * value (downloads carry a sandbox policy and no-store already).
 *
 * Strict-Transport-Security is only honoured by a browser over HTTPS,
 * so it is sent always and the TLS proxy in front decides. It has no
 * includeSubDomains: this host does not speak for its siblings.
 */
const API_HEADERS: readonly (readonly [string, string])[] = [
  ["Cache-Control", "no-store"],
  ["X-Content-Type-Options", "nosniff"],
  ["Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'"],
  ["Referrer-Policy", "no-referrer"],
  ["Strict-Transport-Security", "max-age=31536000"],
  ["Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()"],
];

export function securityHeaders(): MiddlewareHandler {
  return async (c, next) => {
    await next();
    for (const [name, value] of API_HEADERS) {
      if (!c.res.headers.has(name)) c.res.headers.set(name, value);
    }
  };
}
