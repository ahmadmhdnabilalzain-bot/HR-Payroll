/**
 * The demo's code service. It stands in for packages/api's otp.ts and
 * DemoSmsConnector in the browser: codes live in memory, nothing is
 * sent. The randomness is injected by the caller.
 */
import { SMS_MAX_ATTEMPTS } from "./sms-state";

/** A fictional mobile number; never a real one. */
export const DEMO_PHONE = "+971 50 *** 0123";
const CODE_SPACE = 1_000_000;

interface Pending {
  challengeId: string;
  code: string;
  attempts: number;
  spent: boolean;
}

const outbox = new Map<string, Pending>();

/** A random six-digit code, zero padded. `random` is in [0, 1). */
export function demoCode(random: () => number): string {
  return Math.floor(random() * CODE_SPACE).toString().padStart(6, "0");
}

/** Records a code sent to `phone`, replacing any earlier one. */
export function demoSend(phone: string, challengeId: string, code: string):
  void {
  outbox.set(phone, { challengeId, code, attempts: 0, spent: false });
}

/** The code last recorded for `phone` (the demo panel shows it). */
export function demoLastCode(phone: string): string | null {
  const p = outbox.get(phone);
  return p === undefined || p.spent ? null : p.code;
}

export type DemoCheck = "ok" | "wrong" | "locked" | "none";

/** Checks a typed code; counts wrong ones; a right one is spent. */
export function demoCheck(phone: string, challengeId: string,
  typed: string): { outcome: DemoCheck; attemptsLeft: number } {
  const p = outbox.get(phone);
  if (p === undefined || p.challengeId !== challengeId || p.spent) {
    return { outcome: "none", attemptsLeft: 0 };
  }
  if (p.attempts >= SMS_MAX_ATTEMPTS) {
    return { outcome: "locked", attemptsLeft: 0 };
  }
  if (typed === p.code) {
    p.spent = true;
    return { outcome: "ok", attemptsLeft: SMS_MAX_ATTEMPTS - p.attempts };
  }
  p.attempts += 1;
  const attemptsLeft = Math.max(0, SMS_MAX_ATTEMPTS - p.attempts);
  return { outcome: p.attempts >= SMS_MAX_ATTEMPTS ? "locked" : "wrong",
    attemptsLeft };
}

/** Seconds a new code waits, and the life of a code (5 minutes). */
export const DEMO_RESEND_SECONDS = 30;
export const DEMO_EXPIRES_SECONDS = 300;
