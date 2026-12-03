import { log, REQUEST_ID_HEADER } from "../../src/lib/log";
import { LATE, within } from "../../src/lib/within";
import type { PageLanguage, ServiceBinding } from "./types";

export interface ForwardPayload {
  name: string;
  email: string;
  message: string;
  subject: string;
  consent: boolean;
  lang: PageLanguage;
}

type ForwardError = "rate-limited" | "not-configured" | "send-failed" | "send-timeout";
export type ForwardOutcome = { ok: true } | { ok: false; error: ForwardError };

/** Stable codes the sender may answer with that the Function passes on. */
const PASSED_ON = ["rate-limited", "not-configured", "send-timeout"] as const;

/** The host is ignored by a service binding; the path is informational. */
const SENDER_URL = "https://contact-sender.internal/";

/**
 * How long the Function waits for the sender. Longer than everything the
 * sender does (its own 8 s wait for the mail service included), so the
 * sender normally answers first, with the true outcome.
 */
const SENDER_TIMEOUT_MS = 12_000;

/**
 * Hands the validated message to the sender Worker and reads its answer.
 * One attempt only: a retry could send the same e-mail twice. Only event
 * names, statuses and the request id are logged: the message is personal
 * data.
 *
 * The wait is a race against a timer, not only an abort signal: Cloudflare
 * documents that cancellation passes through a service binding, but not
 * that the binding's fetch rejects when a signal on the Request aborts.
 * A timeout is its own outcome, because the mail may still have gone.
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
  const abort = new AbortController();
  const request = new Request(SENDER_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
    signal: abort.signal,
  });
  try {
    const first = await within(binding.fetch(request), timeoutMs);
    if (first === LATE) {
      abort.abort();
      log("error", "contact.sender-timeout", requestId, { afterMs: timeoutMs });
      return { ok: false, error: "send-timeout" };
    }
    return await readAnswer(first, requestId);
  } catch (err) {
    log("error", "contact.sender-unreachable", requestId, { error: nameOf(err) });
    return { ok: false, error: "send-failed" };
  }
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

function passedOn(answer: unknown): ForwardError {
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
