import { getConnInfo } from "@hono/node-server/conninfo";
import type { Context } from "hono";

const ADDRESS = /^[0-9a-fA-F:.]{2,45}$/;

/** Address used when none can be read (tests, a closed socket). */
export const UNKNOWN_IP = "unknown";

/**
 * The caller's address, for throttling and security events only.
 *
 * `hops` is how many trusted reverse proxies sit in front of the API
 * (TRUST_PROXY_HOPS). With 0 the socket address is used and
 * X-Forwarded-For is ignored, because any client can write that
 * header. With `hops` > 0 the entry that many places from the right
 * is used: each trusted proxy appends the address it saw, so the
 * entries to its right are the proxies' own and the ones to its left
 * are whatever the client claimed.
 *
 * Behind a proxy with hops left at 0 every caller shares the proxy's
 * address (one bucket); the deployment notes say to set 1.
 */
export function clientIpOf(c: Context, hops: number): string {
  if (hops > 0) {
    const parts = (c.req.header("x-forwarded-for") ?? "").split(",")
      .map((p) => p.trim()).filter((p) => p !== "");
    const at = parts[parts.length - hops];
    if (at !== undefined && ADDRESS.test(at)) return at;
  }
  try {
    return getConnInfo(c).remote.address ?? UNKNOWN_IP;
  } catch {
    return UNKNOWN_IP;
  }
}
