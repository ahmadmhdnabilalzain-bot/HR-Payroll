import { getConnInfo } from "@hono/node-server/conninfo";
import type { Context } from "hono";
import { isIPv4, isIPv6 } from "node:net";

const ADDRESS = /^[0-9a-fA-F:.]{2,45}$/;

/** Address used when none can be read (tests, a closed socket). */
export const UNKNOWN_IP = "unknown";

/**
 * One key per network, not per address: an IPv4-mapped IPv6 address
 * (::ffff:a.b.c.d) is its IPv4 form, and an IPv6 address is cut to
 * its /64 (a home or office gets a /64 or more, so rotating the low
 * 64 bits would otherwise give a caller endless fresh keys). Anything
 * that is not an address is returned as UNKNOWN_IP.
 */
export function networkOf(raw: string): string {
  const text = raw.trim().replace(/^\[|\]$/g, "").split("%")[0]!;
  if (isIPv4(text)) return text;
  if (!isIPv6(text)) return UNKNOWN_IP;
  const groups = expandV6(text);
  if (groups === null) return UNKNOWN_IP;
  const mapped = groups.slice(0, 5).every((g) => g === 0) &&
    groups[5] === 0xffff;
  if (mapped) {
    const [hi, lo] = [groups[6]!, groups[7]!];
    return `${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`;
  }
  return `${groups.slice(0, 4).map((g) => g.toString(16)).join(":")}::/64`;
}

/** Eight 16-bit groups, or null when the text is not an address. */
function expandV6(text: string): number[] | null {
  let t = text;
  const tail = /(\d+\.\d+\.\d+\.\d+)$/.exec(t);
  if (tail !== null) {
    if (!isIPv4(tail[1]!)) return null;
    const o = tail[1]!.split(".").map(Number);
    t = t.slice(0, -tail[1]!.length) +
      `${((o[0]! << 8) | o[1]!).toString(16)}:` +
      `${((o[2]! << 8) | o[3]!).toString(16)}`;
  }
  const [head, rest, extra] = t.split("::");
  if (extra !== undefined) return null;
  const a = head === "" || head === undefined ? [] : head.split(":");
  const b = rest === undefined || rest === "" ? [] : rest.split(":");
  const fill = rest === undefined ? 0 : 8 - a.length - b.length;
  if (fill < 0 || (rest === undefined && a.length !== 8)) return null;
  const all = [...a, ...Array<string>(fill).fill("0"), ...b]
    .map((g) => parseInt(g, 16));
  return all.length === 8 && all.every((g) => g >= 0 && g <= 0xffff)
    ? all : null;
}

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
    if (at !== undefined && ADDRESS.test(at)) return networkOf(at);
  }
  try {
    return networkOf(getConnInfo(c).remote.address ?? "");
  } catch {
    return UNKNOWN_IP;
  }
}
