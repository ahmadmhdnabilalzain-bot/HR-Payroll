/**
 * The address rule for a new endpoint, in the browser's terms. It
 * mirrors the server's url-guard: https only, and never a localhost or
 * private-network host. The server checks again on every send.
 */
export type UrlProblem = "notUrl" | "notHttps" | "local" | "private";

const V4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
/** A host made only of numbers, dotted or not, in decimal, octal or hex
 * (127.1, 2130706433, 0x7f000001, 0177.0.0.1): an IP in disguise. */
const NUMERIC_HOST = /^(0x[0-9a-f]*|\d+)(\.(0x[0-9a-f]*|\d+))*\.?$/i;
const CANONICAL_V4 = /^\d{1,3}(\.\d{1,3}){3}$/;

/** The four octets' private, loopback, link-local or unspecified ranges. */
function privateV4(h: string): boolean {
  const m = V4.exec(h);
  if (m === null) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127);
}

/** The eight 16-bit groups of an IPv6 address, or null if malformed. A
 * dotted IPv4 tail (::ffff:1.2.3.4) is read as two groups. */
function groupsOf(h: string): number[] | null {
  let s = h;
  const dotted = /(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/.exec(s);
  if (dotted !== null) {
    const o = (dotted[1] ?? "").split(".").map(Number);
    if (o.some((x) => x > 255)) return null;
    s = s.slice(0, dotted.index) +
      `${((o[0] ?? 0) << 8 | (o[1] ?? 0)).toString(16)}:` +
      ((o[2] ?? 0) << 8 | (o[3] ?? 0)).toString(16);
  }
  const halves = s.split("::");
  if (halves.length > 2) return null;
  const side = (x: string): number[] => x === "" ? [] : x.split(":")
    .map((g) => /^[0-9a-f]{1,4}$/i.test(g) ? parseInt(g, 16) : Number.NaN);
  const head = side(halves[0] ?? "");
  if (halves.length === 1) {
    return head.length === 8 && head.every((g) => !Number.isNaN(g))
      ? head : null;
  }
  const tail = side(halves[1] ?? "");
  const fill = 8 - head.length - tail.length;
  if (fill < 1) return null;
  const all = [...head, ...new Array<number>(fill).fill(0), ...tail];
  return all.every((g) => !Number.isNaN(g)) ? all : null;
}

/**
 * IPv6 private and reserved ranges: unspecified, loopback and the
 * deprecated IPv4-compatible ::/96; IPv4-mapped ::ffff:0:0/96 and the
 * NAT64 64:ff9b::/96, judged by the IPv4 address inside; unique-local
 * fc00::/7; link-local fe80::/10 and site-local fec0::/10. A malformed
 * address is refused.
 */
function privateV6(h: string): boolean {
  const g = groupsOf(h);
  if (g === null) return true;
  const v4 = (hi: number, lo: number): boolean => privateV4(
    `${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
  if (g.slice(0, 6).every((x) => x === 0)) return true;
  if (g.slice(0, 5).every((x) => x === 0) && g[5] === 0xffff) {
    return v4(g[6] ?? 0, g[7] ?? 0);
  }
  if (g[0] === 0x64 && g[1] === 0xff9b && g.slice(2, 6)
    .every((x) => x === 0)) return v4(g[6] ?? 0, g[7] ?? 0);
  const first = g[0] ?? 0;
  return (first & 0xfe00) === 0xfc00 || (first & 0xffc0) === 0xfe80 ||
    (first & 0xffc0) === 0xfec0;
}

/** The host as the user typed it, before the browser normalises it. */
function rawHost(raw: string): string {
  const m = /^[a-z][a-z0-9+.-]*:\/\/(?:[^/?#]*@)?([^/?#]*)/i
    .exec(raw.trim());
  if (m === null || m[1] === undefined) return "";
  return m[1].startsWith("[") ? m[1] : m[1].replace(/:\d*$/, "");
}

/** The first reason an address is refused, or null when it may be used. */
export function urlProblem(raw: string): UrlProblem | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return "notUrl";
  }
  if (u.protocol !== "https:") return "notHttps";
  const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, "")
    .replace(/\.$/, "");
  if (h === "") return "notUrl";
  const typed = rawHost(raw);
  if (NUMERIC_HOST.test(typed) && !CANONICAL_V4.test(typed)) {
    return "private";
  }
  // A one-word host is on this network, not on the public internet.
  if (!h.includes(".") && !h.includes(":")) return "local";
  if (h.endsWith(".localhost")) return "local";
  if (privateV4(h) || (h.includes(":") && privateV6(h))) return "private";
  return null;
}
