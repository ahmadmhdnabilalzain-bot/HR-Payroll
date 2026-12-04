import { log } from "../../../src/lib/log";
import { LATE, within } from "../../../src/lib/within";
import type { OutgoingEmail, SendEmailBinding } from "./types";

const CLOUDFLARE_CODE = /^E_[A-Z_]+$/;

/**
 * How long the sender waits for the mail service before giving up.
 * Measured on Cloudflare, a healthy send takes 7 to 8 seconds, so the wait
 * sits well above that. The Pages Function waits longer still (see
 * functions/_shared/forward.ts); keep it that way when changing this.
 */
const SEND_TIMEOUT_MS = 20_000;

/**
 * Sends one e-mail, once. "failed" means the mail service refused it;
 * "timeout" means it had not answered in time, so the mail may still have
 * gone. Only the Cloudflare error code is logged: the error text can name
 * the recipient.
 *
 * Never retried inside this function or inside a visitor's request. After a
 * send that timed out the message stays in the outbox and the cron tries it
 * again later (see lib/outbox.ts). A timed-out send may still have gone
 * through, so the owner may, rarely, receive one message twice. That is the
 * accepted trade-off: a rare duplicate rather than a lost message.
 */
export async function deliver(
  binding: SendEmailBinding,
  mail: OutgoingEmail,
  requestId: string,
  timeoutMs = SEND_TIMEOUT_MS,
): Promise<"sent" | "failed" | "timeout"> {
  try {
    const first = await within(binding.send(mail), timeoutMs);
    if (first === LATE) {
      log("error", "contact.send-timeout", requestId, { afterMs: timeoutMs });
      return "timeout";
    }
    return "sent";
  } catch (err) {
    log("error", "contact.send-failed", requestId, { code: codeOf(err) });
    return "failed";
  }
}

function codeOf(err: unknown): string {
  if (typeof err !== "object" || err === null || !("code" in err)) {
    return "unknown";
  }
  const code = err.code;
  return typeof code === "string" && CLOUDFLARE_CODE.test(code)
    ? code
    : "unknown";
}
