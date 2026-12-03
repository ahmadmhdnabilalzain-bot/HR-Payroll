import { log, REQUEST_ID_HEADER } from "../../src/lib/log";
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

/** How long the Function waits for the sender before giving up. */
const SENDER_TIMEOUT_MS = 10_000;

/**
 * Hands the validated message to the sender Worker and reads its answer.
 * One attempt only: a retry could send the same e-mail twice. Only event
 * names, statuses and the request id are logged: the message is personal
 * data.
 */
export async function forwardToSender(
  binding: ServiceBinding,
  payload: ForwardPayload,
  visitorIp: string | null,
  requestId: string,
  timeoutMs = SENDER_TIMEOUT_MS,
): Promise<ForwardOutcome> {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    [REQUEST_ID_HEADER]: requestId,
  };
  if (visitorIp !== null && visitorIp !== "") {
    headers["x-visitor-ip"] = visitorIp;
  }
  const request = new Request(SENDER_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeoutMs),
  });
  let response: Response;
  try {
    response = await binding.fetch(request);
  } catch (err) {
    const timedOut = nameOf(err) === "TimeoutError" || nameOf(err) === "AbortError";
    log("error", timedOut ? "contact.sender-timeout" : "contact.sender-unreachable", requestId, {
      error: nameOf(err),
    });
    return { ok: false, error: "send-failed" };
  }
  return readAnswer(response, requestId);
}

async function readAnswer(response: Response, requestId: string): Promise<ForwardOutcome> {
  let answer: unknown;
  try {
    answer = await response.json();
  } catch {
    log("error", "contact.sender-answer-unreadable", requestId, { status: response.status });
    return { ok: false, error: "send-failed" };
  }
  if (response.status === 200 && isOk(answer)) return { ok: true };
  const error = passedOn(answer);
  log(error === "rate-limited" ? "warn" : "error", "contact.sender-refused", requestId, {
    status: response.status,
    error,
  });
  return { ok: false, error };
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
