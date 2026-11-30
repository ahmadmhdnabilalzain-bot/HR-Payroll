import type { WebhookErrorCode } from "@payroll/contract";
import { isIP } from "node:net";
import { isPublicAddress } from "./url-guard";

/**
 * DNS check for an outgoing webhook, on top of the syntactic guard in
 * url-guard.ts. The host is resolved once, every address in the answer
 * must be public, and the first one is returned as the vetted address.
 * The caller connects to THAT address (a pinned lookup), never to the
 * name again: a second DNS answer that differs after the check (DNS
 * rebinding) is then never used. A name that resolves to even one
 * private, loopback, link-local, metadata or reserved address is
 * refused whole, because the connection could otherwise land on it.
 */
export type ResolveHost = (host: string) => Promise<string[]>;

export type Vetted =
  | { ok: true; address: string; addresses: string[]; family: 4 | 6 }
  | { ok: false; code: Extract<WebhookErrorCode, "HOST_NOT_PUBLIC" |
    "NETWORK" | "TIMEOUT"> };

/** Tuning, not a rule: how long a DNS answer may take. */
export const RESOLVE_TIMEOUT_MS = 5_000;

/** An address as plain text: brackets off, lower case; null if it is not
 * a bare IP (a zone id such as "%eth0" or any other text is refused). */
export function bareAddress(raw: string): string | null {
  const text = raw.trim().replace(/^\[|\]$/g, "").toLowerCase();
  return isIP(text) === 0 ? null : text;
}

const refuse = (code: "HOST_NOT_PUBLIC" | "NETWORK" | "TIMEOUT"): Vetted =>
  ({ ok: false, code });

async function answerOf(host: string, resolve: ResolveHost, timeoutMs: number)
  : Promise<string[] | "TIMEOUT" | "NETWORK"> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<"TIMEOUT">((done) => {
    timer = setTimeout(() => done("TIMEOUT"), timeoutMs);
  });
  try {
    return await Promise.race([resolve(host), late]);
  } catch {
    return "NETWORK";
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Resolves `host` and vets the answer. Refuses an empty answer, any
 * address that is not a plain IP, and any address that is not public.
 * A resolver that fails or is too slow is refused too, so it can never
 * be read as permission.
 */
export async function vetHost(host: string, resolve: ResolveHost,
  timeoutMs: number = RESOLVE_TIMEOUT_MS): Promise<Vetted> {
  const literal = bareAddress(host);
  const raw = literal !== null ? [literal]
    : await answerOf(host, resolve, timeoutMs);
  if (raw === "TIMEOUT" || raw === "NETWORK") return refuse(raw);
  const clean = raw.map(bareAddress);
  const addresses = [...new Set(clean.filter((a): a is string => a !== null))];
  const first = addresses[0];
  if (first === undefined || clean.includes(null) ||
    !addresses.every(isPublicAddress)) return refuse("HOST_NOT_PUBLIC");
  return { ok: true, address: first, addresses,
    family: isIP(first) === 6 ? 6 : 4 };
}

/**
 * True when the address a connection actually used is the one vetted.
 * A caller that cannot pin the lookup can compare after connecting.
 */
export function sameVettedAddress(vetted: Vetted, used: string): boolean {
  const bare = bareAddress(used);
  return vetted.ok && bare !== null && vetted.addresses.includes(bare);
}
