/**
 * The demo's code service. It stands in for packages/api's otp.ts and
 * DemoSmsConnector in the browser: nothing is sent. The code it made
 * is kept in the demo store (signInCode, setup/security/signin-code.ts),
 * so this file is pure: each function takes the record and returns the
 * next one. The randomness is injected by the caller.
 */
import { SMS_MAX_ATTEMPTS } from "./sms-state";

/** A fictional mobile number; never a real one. */
export const DEMO_PHONE = "+971 50 *** 0123";
const CODE_SPACE = 1_000_000;

/** The code last made for a challenge, with the tries counted. */
export interface DemoCode {
  challengeId: string;
  code: string;
  attempts: number;
  spent: boolean;
}

/** A random six-digit code, zero padded. `random` is in [0, 1). */
export function demoCode(random: () => number): string {
  return Math.floor(random() * CODE_SPACE).toString().padStart(6, "0");
}

/** The record for a code just sent. */
export function newDemoCode(challengeId: string, code: string): DemoCode {
  return { challengeId, code, attempts: 0, spent: false };
}

/** The code the demo panel shows: none once it is spent. */
export function demoLastCode(p: DemoCode | null): string | null {
  return p === null || p.spent ? null : p.code;
}

export type DemoCheck = "ok" | "wrong" | "locked" | "none";

/**
 * Checks a typed code. A wrong one counts; a right one is spent. Returns
 * the next record (the same one when nothing counts).
 */
export function checkDemoCode(p: DemoCode | null, challengeId: string,
  typed: string): { outcome: DemoCheck; attemptsLeft: number;
    next: DemoCode | null } {
  if (p === null || p.challengeId !== challengeId || p.spent) {
    return { outcome: "none", attemptsLeft: 0, next: p };
  }
  if (p.attempts >= SMS_MAX_ATTEMPTS) {
    return { outcome: "locked", attemptsLeft: 0, next: p };
  }
  if (typed === p.code) {
    return { outcome: "ok", attemptsLeft: SMS_MAX_ATTEMPTS - p.attempts,
      next: { ...p, spent: true } };
  }
  const attempts = p.attempts + 1;
  const attemptsLeft = Math.max(0, SMS_MAX_ATTEMPTS - attempts);
  return { outcome: attempts >= SMS_MAX_ATTEMPTS ? "locked" : "wrong",
    attemptsLeft, next: { ...p, attempts } };
}

/** Seconds a new code waits, and the life of a code (5 minutes). */
export const DEMO_RESEND_SECONDS = 30;
export const DEMO_EXPIRES_SECONDS = 300;
