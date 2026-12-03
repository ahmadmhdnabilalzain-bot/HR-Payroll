import type { PageLanguage, ServiceBinding } from "./types";

export interface ForwardPayload {
  name: string;
  email: string;
  message: string;
  subject: string;
  consent: boolean;
  lang: PageLanguage;
}

export type ForwardOutcome =
  | { ok: true }
  | { ok: false; error: "rate-limited" | "not-configured" | "send-failed" };

/** Stable codes the sender may answer with that the Function passes on. */
const PASSED_ON = ["rate-limited", "not-configured"] as const;

/** The host is ignored by a service binding; the path is informational. */
const SENDER_URL = "https://contact-sender.internal/";

/**
 * Hands the validated message to the sender Worker and reads its answer.
 * Only error names are logged: the message text is personal data.
 */
export async function forwardToSender(
  binding: ServiceBinding,
  payload: ForwardPayload,
  visitorIp: string | null,
): Promise<ForwardOutcome> {
  const headers: Record<string, string> = {
    "content-type": "application/json",
  };
  if (visitorIp !== null && visitorIp !== "") {
    headers["x-visitor-ip"] = visitorIp;
  }
  const request = new Request(SENDER_URL, {
    method: "POST",
    headers,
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
  return { ok: false, error: passedOn(answer) };
}

type Passed = "rate-limited" | "not-configured" | "send-failed";

function passedOn(answer: unknown): Passed {
  if (!isFailure(answer)) return "send-failed";
  const match = PASSED_ON.find((code) => code === answer.error);
  return match ?? "send-failed";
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
