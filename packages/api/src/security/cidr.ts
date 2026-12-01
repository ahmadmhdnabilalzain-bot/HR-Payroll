/**
 * IPv4 and IPv6 ranges (CIDR), pure: no I/O, no clock.
 *
 * Rules, so a list means what IT typed:
 * - A range needs its prefix (`10.20.0.0/24`). A bare address is not a
 *   range.
 * - Host bits must be zero. `10.20.0.15/24` is refused, not read as
 *   10.20.0.0/24: a silent rewrite could widen or narrow a range.
 * - Octets and groups are strict: 0 to 255 for an octet, no leading
 *   zeros ("010"), 1 to 4 hex digits per IPv6 group, one "::" at most.
 * - An IPv4-mapped address (::ffff:a.b.c.d) is its IPv4 address. A
 *   mapped range is converted: ::ffff:10.0.0.0/104 is 10.0.0.0/8. A
 *   mapped range shorter than /96 is refused, as it spans non-IPv4
 *   space.
 * - A zone id (fe80::1%eth0) is stripped from an address. A range with
 *   a zone id is refused.
 * - An IPv6 range never contains an IPv4 address, and the reverse.
 */

export type Family = 4 | 6;

export interface Address {
  readonly family: Family;
  /** 4 bytes for IPv4, 16 for IPv6. */
  readonly bytes: readonly number[];
}

export interface Cidr {
  readonly family: Family;
  /** The network address, 4 or 16 bytes, host bits zero. */
  readonly network: readonly number[];
  readonly prefix: number;
}

const DEC_OCTET = /^(0|[1-9]\d{0,2})$/;
const HEX_GROUP = /^[0-9a-fA-F]{1,4}$/;
const PREFIX = /^(0|[1-9]\d{0,2})$/;
const ZONE = /^[A-Za-z0-9._-]+$/;
const MAPPED_PREFIX = 96;

function parseV4(text: string): number[] | null {
  const parts = text.split(".");
  if (parts.length !== 4) return null;
  const bytes: number[] = [];
  for (const part of parts) {
    if (!DEC_OCTET.test(part)) return null;
    const value = Number(part);
    if (value > 255) return null;
    bytes.push(value);
  }
  return bytes;
}

/** Sixteen bytes, or null. The text must contain a colon. */
function parseV6(text: string): number[] | null {
  let body = text;
  const lastColon = text.lastIndexOf(":");
  const tail = text.slice(lastColon + 1);
  if (tail.includes(".")) {
    const v4 = parseV4(tail);
    if (v4 === null) return null;
    const hi = ((v4[0] ?? 0) << 8) | (v4[1] ?? 0);
    const lo = ((v4[2] ?? 0) << 8) | (v4[3] ?? 0);
    body = `${text.slice(0, lastColon + 1)}${hi.toString(16)}:` +
      lo.toString(16);
  }
  const halves = body.split("::");
  if (halves.length > 2) return null;
  const compressed = halves.length === 2;
  const head = halves[0] === "" ? [] : (halves[0] ?? "").split(":");
  const rest = compressed && halves[1] !== ""
    ? (halves[1] ?? "").split(":") : [];
  const count = head.length + rest.length;
  if (compressed ? count > 7 : count !== 8) return null;
  const groups = [...head, ...Array<string>(8 - count).fill("0"), ...rest];
  if (!groups.every((g) => HEX_GROUP.test(g))) return null;
  return groups.flatMap((g) => {
    const value = parseInt(g, 16);
    return [value >> 8, value & 255];
  });
}

function isMapped(bytes: readonly number[]): boolean {
  return bytes.slice(0, 10).every((b) => b === 0) &&
    bytes[10] === 255 && bytes[11] === 255;
}

/** An address as bytes. A zone id is stripped; a mapped one is IPv4. */
export function parseAddress(text: string): Address | null {
  const pct = text.indexOf("%");
  const host = pct < 0 ? text : text.slice(0, pct);
  if (pct >= 0) {
    if (!host.includes(":") || !ZONE.test(text.slice(pct + 1))) return null;
  }
  if (!host.includes(":")) {
    const v4 = parseV4(host);
    return v4 === null ? null : { family: 4, bytes: v4 };
  }
  const v6 = parseV6(host);
  if (v6 === null) return null;
  return isMapped(v6) ? { family: 4, bytes: v6.slice(12) }
    : { family: 6, bytes: v6 };
}

/** Bits of the network part in byte `i` of a range (0 to 8 of them). */
function netMask(prefix: number, i: number): number {
  const bits = Math.min(8, Math.max(0, prefix - i * 8));
  return (0xff << (8 - bits)) & 0xff;
}

function hostBitsSet(bytes: readonly number[], prefix: number): boolean {
  return bytes.some((b, i) => (b & ~netMask(prefix, i) & 0xff) !== 0);
}

/** A range as `address/prefix`, or null when it is not one. */
export function parseCidr(text: string): Cidr | null {
  const parts = text.split("/");
  if (parts.length !== 2) return null;
  const [addr = "", digits = ""] = parts;
  if (addr.includes("%") || !PREFIX.test(digits)) return null;
  let prefix = Number(digits);
  let family: Family;
  let network: number[];
  if (addr.includes(":")) {
    const v6 = parseV6(addr);
    if (v6 === null) return null;
    if (isMapped(v6)) {
      if (prefix < MAPPED_PREFIX) return null;
      family = 4;
      network = v6.slice(12);
      prefix -= MAPPED_PREFIX;
    } else {
      family = 6;
      network = v6;
    }
  } else {
    const v4 = parseV4(addr);
    if (v4 === null) return null;
    family = 4;
    network = v4;
  }
  if (prefix > network.length * 8) return null;
  if (hostBitsSet(network, prefix)) return null;
  return { family, network, prefix };
}

export function isValidCidr(text: string): boolean {
  return parseCidr(text) !== null;
}

/** True when the address lies inside the range. Families must match. */
export function contains(range: Cidr, address: Address): boolean {
  if (range.family !== address.family) return false;
  return range.network.every((b, i) => {
    const mask = netMask(range.prefix, i);
    return (b & mask) === ((address.bytes[i] ?? 0) & mask);
  });
}

/**
 * An address as text: dotted for IPv4, eight groups for IPv6 (lower
 * case, no zero compression). Used so a request address enters the gate
 * in one form, whatever form the caller sent it in.
 */
export function formatAddress(a: Address): string {
  if (a.family === 4) return a.bytes.join(".");
  const groups: string[] = [];
  for (let i = 0; i < 16; i += 2) {
    const hi = (a.bytes[i] ?? 0) << 8;
    groups.push((hi | (a.bytes[i + 1] ?? 0)).toString(16));
  }
  return groups.join(":");
}
