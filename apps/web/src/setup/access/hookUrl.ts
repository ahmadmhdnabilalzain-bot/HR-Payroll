/**
 * The address rule for a new endpoint, in the browser's terms. It
 * mirrors the server's url-guard: https only, and never a localhost or
 * private-network host. The server checks again on every send.
 */
export type UrlProblem = "notUrl" | "notHttps" | "local" | "private";

const V4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function privateV4(h: string): boolean {
  const m = V4.exec(h);
  if (m === null) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127);
}

function privateV6(h: string): boolean {
  if (!h.includes(":")) return false;
  return h === "::1" || h === "::" || /^f[cd]/.test(h) ||
    /^fe[89ab]/.test(h);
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
  const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (h === "") return "notUrl";
  // A one-word host is on this network, not on the public internet.
  if (!h.includes(".") && !h.includes(":")) return "local";
  if (h.endsWith(".localhost")) return "local";
  if (privateV4(h) || privateV6(h)) return "private";
  return null;
}
