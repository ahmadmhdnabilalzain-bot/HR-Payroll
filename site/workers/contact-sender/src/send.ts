import { log } from "../../../src/lib/log";
import type { OutgoingEmail, SendEmailBinding } from "./types";

const CLOUDFLARE_CODE = /^E_[A-Z_]+$/;

/** How long the sender waits for the mail service before giving up. */
const SEND_TIMEOUT_MS = 8_000;

/**
 * Sends one e-mail, once. Returns false on failure or when the mail
 * service has not answered in time, after logging only the Cloudflare
 * error code: the error text can name the recipient.
 *
 * Never retried, here or by the caller: a send that timed out may still
 * have gone through, and a second attempt would deliver the mail twice.
 */
export async function deliver(
  binding: SendEmailBinding,
  mail: OutgoingEmail,
  requestId: string,
  timeoutMs = SEND_TIMEOUT_MS,
): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<"late">((resolve) => {
    timer = setTimeout(() => resolve("late"), timeoutMs);
  });
  try {
    const first = await Promise.race([binding.send(mail), late]);
    if (first === "late") {
      log("error", "contact.send-timeout", requestId, { afterMs: timeoutMs });
      return false;
    }
    return true;
  } catch (err) {
    log("error", "contact.send-failed", requestId, { code: codeOf(err) });
    return false;
  } finally {
    clearTimeout(timer);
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
