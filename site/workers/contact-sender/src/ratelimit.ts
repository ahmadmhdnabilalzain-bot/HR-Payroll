import type { Env } from "./types";

/** Set by the Pages Function from the visitor's CF-Connecting-IP. */
export const VISITOR_IP_HEADER = "x-visitor-ip";

const SHARED_KEY = "ip:shared";

/**
 * True when the visitor may send. The IP is only ever used as a key: it is
 * never logged or written to the e-mail. Without the binding the request
 * proceeds and a structured warning (no IP) is logged.
 */
export async function admit(request: Request, env: Env): Promise<boolean> {
  if (env.RATE_LIMIT === undefined) {
    console.warn(JSON.stringify({ event: "contact.rate-limit-unbound" }));
    return true;
  }
  const { success } = await env.RATE_LIMIT.limit({ key: keyFor(request) });
  return success;
}

function keyFor(request: Request): string {
  const ip = request.headers.get(VISITOR_IP_HEADER)?.trim() ?? "";
  return ip === "" ? SHARED_KEY : `ip:${ip}`;
}
