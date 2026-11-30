/**
 * Server-side request forgery guard for outgoing webhooks. A webhook URL is typed by an
 * administrator, so without this guard it could point the server at itself, the cloud metadata
 * service (169.254.169.254) or machines on the private network. Rules:
 *   - https only, no user name or password in the URL;
 *   - the host may not be, or resolve to, a private, loopback, link-local, shared, documentation,
 *     multicast or reserved address (IPv4 or IPv6, including IPv4-mapped IPv6);
 *   - the check is repeated when the connection is made (see `guardedLookup`), so a DNS answer
 *     that changes after the URL was saved (DNS rebinding) is still refused.
 */
import { BlockList, isIP } from "node:net";
import { lookup } from "node:dns";
import type { LookupAddress, LookupOptions } from "node:dns";

const blocked = new BlockList();
const V4: Array<[string, number]> = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
];
const V6: Array<[string, number]> = [
  ["::", 128],
  ["::1", 128],
  ["64:ff9b::", 96],
  ["100::", 64],
  ["2001:db8::", 32],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
];
for (const [net, bits] of V4) blocked.addSubnet(net, bits, "ipv4");
for (const [net, bits] of V6) blocked.addSubnet(net, bits, "ipv6");

/** The IPv4 address inside an IPv4-mapped or -compatible IPv6 address ("::ffff:10.0.0.1"), if any. */
function embeddedIpv4(ip: string): string | null {
  const match = /^::(?:ffff:)?(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (match) return match[1];
  const hex = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(ip);
  if (!hex) return null;
  const hi = parseInt(hex[1], 16);
  const lo = parseInt(hex[2], 16);
  return [hi >> 8, hi & 255, lo >> 8, lo & 255].join(".");
}

/** True for any address a webhook may not reach. Unparseable input counts as not allowed. */
export function isForbiddenAddress(ip: string): boolean {
  const bare = ip.replace(/^\[|\]$/g, "").split("%")[0];
  const v4 = isIP(bare) === 6 ? embeddedIpv4(bare) : null;
  if (v4) return blocked.check(v4, "ipv4");
  const family = isIP(bare);
  if (family === 4) return blocked.check(bare, "ipv4");
  if (family === 6) return blocked.check(bare, "ipv6");
  return true;
}

const LOCAL_NAMES = /(^|\.)(localhost|local|internal|localdomain|home\.arpa)$/i;

/** Checks the form of a webhook URL without network access. Returns the problem, or null. */
export function urlProblem(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return "Enter a full address starting with https://";
  }
  if (url.protocol !== "https:") return "Webhook addresses must use https://, so events are encrypted on the way.";
  if (url.username || url.password)
    return "Do not put a user name or password in the address; the signature proves the sender.";
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (LOCAL_NAMES.test(host) || (!host.includes(".") && isIP(host) === 0)) {
    return "The address must be a public internet name, not a local or internal one.";
  }
  if (isIP(host) && isForbiddenAddress(host)) return "The address points at a private or reserved network address.";
  return null;
}

type LookupCallback = (err: NodeJS.ErrnoException | null, address: string | LookupAddress[], family?: number) => void;

/**
 * DNS lookup for the outgoing connection: resolves the host and refuses the connection if any
 * address it resolves to is forbidden. Passed as `lookup` to https.request.
 */
export function guardedLookup(hostname: string, options: LookupOptions, callback: LookupCallback): void {
  lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, "");
    const list = addresses as LookupAddress[];
    const bad = list.find((a) => isForbiddenAddress(a.address));
    if (bad || list.length === 0) {
      const refusal = new Error(
        `Refused: ${hostname} resolves to a private or reserved address.`,
      ) as NodeJS.ErrnoException;
      refusal.code = "EWEBHOOKFORBIDDEN";
      return callback(refusal, "");
    }
    if (options.all) return callback(null, list);
    return callback(null, list[0].address, list[0].family);
  });
}

/** Resolves the URL's host now and reports a forbidden or unknown address (used when saving). */
export function resolveProblem(raw: string): Promise<string | null> {
  const host = new URL(raw).hostname.replace(/^\[|\]$/g, "");
  if (isIP(host)) return Promise.resolve(isForbiddenAddress(host) ? "The address points at a private network." : null);
  return new Promise((resolve) => {
    guardedLookup(host, { all: true }, (error) => {
      if (!error) return resolve(null);
      resolve(
        error.code === "EWEBHOOKFORBIDDEN"
          ? `${host} resolves to a private or reserved address, which webhooks may not reach.`
          : `${host} could not be found. Check the address.`,
      );
    });
  });
}
