import type { OutgoingEmail, SendEmailBinding } from "./types";

const CLOUDFLARE_CODE = /^E_[A-Z_]+$/;

/**
 * Sends one e-mail. Returns false on failure after logging only the
 * Cloudflare error code: the error text can name the recipient.
 */
export async function deliver(
  binding: SendEmailBinding,
  mail: OutgoingEmail,
): Promise<boolean> {
  try {
    await binding.send(mail);
    return true;
  } catch (err) {
    const line = { event: "contact.send-failed", code: codeOf(err) };
    console.error(JSON.stringify(line));
    return false;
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
