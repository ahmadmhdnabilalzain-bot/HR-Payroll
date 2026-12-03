import { log } from "../../../src/lib/log";
import type { Env } from "./types";

/** Set by the Pages Function from the visitor's CF-Connecting-IP. */
const VISITOR_IP_HEADER = "x-visitor-ip";

const SHARED_KEY = "ip:shared";

/**
 * True when the visitor may send. The IP is only ever used as a key: it is
 * never logged or written to the e-mail.
 *
 * The limit fails OPEN, on purpose: without the binding, or when the
 * binding itself errors, the request proceeds and a warning (no IP) is
 * logged. A missing limiter must not stop a real demo request; the
 * honeypot, the consent box and the origin check still stand.
 */
export async function admit(request: Request, env: Env, requestId: string): Promise<boolean> {
  if (env.RATE_LIMIT === undefined) {
    log("warn", "contact.rate-limit-unbound", requestId);
    return true;
  }
  const key = keyFor(request);
  // No visitor address reached us: all such requests share one bucket.
  if (key === SHARED_KEY) log("warn", "contact.rate-limit-shared-key", requestId);
  try {
    const { success } = await env.RATE_LIMIT.limit({ key });
    if (!success) log("warn", "contact.rate-limited", requestId);
    return success;
  } catch (err) {
    log("warn", "contact.rate-limit-error", requestId, {
      error: err instanceof Error ? err.name : "unknown",
    });
    return true;
  }
}

function keyFor(request: Request): string {
  const ip = request.headers.get(VISITOR_IP_HEADER)?.trim() ?? "";
  return ip === "" ? SHARED_KEY : `ip:${ip}`;
}
