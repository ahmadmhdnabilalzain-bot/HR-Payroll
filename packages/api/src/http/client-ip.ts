import { getConnInfo } from "@hono/node-server/conninfo";
import type { Context } from "hono";
import { formatAddress, parseAddress } from "../security/cidr";

/**
 * Where a request's address comes from. There is one address parser,
 * `parseAddress` in security/cidr.ts, and this file only chooses which
 * text to give it and what to do with the answer. Nothing here parses
 * an address itself.
 */

/** Address used when none can be read (tests, a closed socket). */
export const UNKNOWN_IP = "unknown";

/**
 * The throttle key for an address text: one key per network, not per
 * address. An IPv4-mapped IPv6 address is its IPv4 form, and an IPv6
 * address is cut to its /64 (a home or office gets a /64 or more, so
 * rotating the low 64 bits would otherwise give a caller endless fresh
 * keys). Anything that does not parse is UNKNOWN_IP.
 */
export function networkOf(raw: string): string {
  const a = parseAddress(raw);
  if (a === null) return UNKNOWN_IP;
  if (a.family === 4) return a.bytes.join(".");
  const groups: string[] = [];
  for (let i = 0; i < 4; i++) {
    groups.push((((a.bytes[2 * i] ?? 0) << 8) | (a.bytes[2 * i + 1] ?? 0))
      .toString(16));
  }
  return `${groups.join(":")}::/64`;
}

/** The raw text of the address the request came from, or null. */
function sourceText(c: Context, hops: number): string | null {
  if (hops > 0) {
    const parts = (c.req.header("x-forwarded-for") ?? "").split(",")
      .map((p) => p.trim()).filter((p) => p !== "");
    return parts[parts.length - hops] ?? null;
  }
  try {
    return getConnInfo(c).remote.address ?? null;
  } catch {
    return null;
  }
}

/**
 * The caller's address for throttling and security events only: the
 * network key (see networkOf). `hops` is how many trusted reverse
 * proxies sit in front of the API (TRUST_PROXY_HOPS). With 0 the socket
 * address is used and X-Forwarded-For is ignored, because any client can
 * write that header. With `hops` > 0 the entry that many places from the
 * right is used, since each trusted proxy appends the address it saw. If
 * that entry does not parse, the socket address is used, as before.
 */
export function clientIpOf(c: Context, hops: number): string {
  const hop = hops > 0 ? sourceText(c, hops) : null;
  const raw = hop !== null && parseAddress(hop) !== null
    ? hop : sourceText(c, 0);
  return raw === null ? UNKNOWN_IP : networkOf(raw);
}

/**
 * The caller's address as the sign-in network gate reads it: the same
 * text the allow-list is matched against, IPv4-mapped IPv6 already
 * turned into IPv4. Null when the address cannot be read, and the gate
 * refuses a null address while its list is on (fail closed). Unlike
 * clientIpOf there is no fall back to the socket: a bad entry at the
 * trusted hop is not the client's address, so it is not used.
 */
export function clientAddressOf(c: Context, hops: number): string | null {
  const raw = sourceText(c, hops);
  if (raw === null) return null;
  const a = parseAddress(raw);
  return a === null ? null : formatAddress(a);
}
