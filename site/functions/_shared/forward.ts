import type { PageLanguage, ServiceBinding } from "./types";

export interface ForwardPayload {
  name: string;
  email: string;
  message: string;
  lang: PageLanguage;
}

export type ForwardOutcome =
  | { ok: true }
  | { ok: false; error: "not-configured" | "send-failed" };

/** The host is ignored by a service binding; the path is informational. */
const SENDER_URL = "https://contact-sender.internal/";

/**
 * Hands the validated message to the sender Worker and reads its answer.
 * Only error names are logged: the message text is personal data.
 */
export async function forwardToSender(
  binding: ServiceBinding,
  payload: ForwardPayload,
): Promise<ForwardOutcome> {
  const request = new Request(SENDER_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  let response: Response;
  try {
    response = await binding.fetch(request);
  } catch (err) {
    const line = { event: "contact.sender-unreachable", error: nameOf(err) };
    console.error(JSON.stringify(line));
    return { ok: false, error: "send-failed" };
  }
  return readAnswer(response);
}

async function readAnswer(response: Response): Promise<ForwardOutcome> {
  const answer = await response.json().catch(() => null);
  if (response.status === 200 && isOk(answer)) return { ok: true };
  const error = isFailure(answer) && answer.error === "not-configured";
  return { ok: false, error: error ? "not-configured" : "send-failed" };
}

function isOk(value: unknown): boolean {
  return (
    typeof value === "object" &&
    value !== null &&
    "ok" in value &&
    value.ok === true
  );
}

function isFailure(value: unknown): value is { error?: unknown } {
  return typeof value === "object" && value !== null && "error" in value;
}

function nameOf(err: unknown): string {
  return err instanceof Error ? err.name : "unknown";
}
