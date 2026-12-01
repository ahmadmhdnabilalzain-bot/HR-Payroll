/**
 * The mobile-code step as pure state: a reducer over the person's
 * actions and the replies of the code service. No clock here: the
 * component ticks once a second, so every timer is a `tick` action.
 * Mirrors the rules of packages/api/src/security/otp.ts (six digits,
 * five attempts, a 30-second resend wait, a five-minute life).
 */
export const SMS_DIGITS = 6;
export const SMS_MAX_ATTEMPTS = 5;

export type SmsError = "wrong" | "expired" | "locked" | "resend-soon"
  | "send-failed";
export type SmsPhase = "idle" | "sending" | "sent" | "checking" | "passed";

export interface SmsState {
  phase: SmsPhase;
  challengeId: string | null;
  sentTo: string | null;
  /** Seconds until a new code may be asked for. */
  resendIn: number;
  /** Seconds until the code expires. */
  expiresIn: number;
  attemptsLeft: number;
  digits: readonly string[];
  error: SmsError | null;
  /** True once the code can no longer be checked (locked or expired). */
  spent: boolean;
}

export const initialSms: SmsState = {
  phase: "idle",
  challengeId: null,
  sentTo: null,
  resendIn: 0,
  expiresIn: 0,
  attemptsLeft: SMS_MAX_ATTEMPTS,
  digits: Array.from({ length: SMS_DIGITS }, () => ""),
  error: null,
  spent: false,
};

export type SmsAction =
  | { type: "send" }
  | { type: "sent"; challengeId: string; sentTo: string;
    resendAfterSeconds: number; expiresInSeconds: number }
  | { type: "send-failed" }
  | { type: "digit"; index: number; value: string }
  | { type: "check" }
  | { type: "checked"; outcome: "ok" | "wrong" | "expired" | "locked"
    | "used"; attemptsLeft: number }
  | { type: "tick" }
  | { type: "reset" };

/** A new code may be asked for: idle or sent, and the wait is over. */
export function canSend(s: SmsState): boolean {
  return (s.phase === "idle" || s.phase === "sent") && s.resendIn === 0;
}

/** Every box has a digit, and the code can still be checked. */
export function canCheck(s: SmsState): boolean {
  return s.phase === "sent" && !s.spent &&
    s.digits.every((d) => d.length === 1);
}

export function enteredCode(s: SmsState): string {
  return s.digits.join("");
}

/** A timer is running: the resend wait, or the life of the code. */
export function isTicking(s: SmsState): boolean {
  return s.phase === "sent" && !s.spent &&
    (s.resendIn > 0 || s.expiresIn > 0);
}

const blank = (s: SmsState): SmsState => ({ ...s,
  digits: initialSms.digits });

export function smsReducer(s: SmsState, a: SmsAction): SmsState {
  switch (a.type) {
    case "send":
      if (canSend(s)) return { ...s, phase: "sending", error: null };
      return s.resendIn > 0 ? { ...s, error: "resend-soon" } : s;
    case "sent":
      return { ...s, phase: "sent", challengeId: a.challengeId,
        sentTo: a.sentTo, resendIn: a.resendAfterSeconds,
        expiresIn: a.expiresInSeconds, attemptsLeft: SMS_MAX_ATTEMPTS,
        digits: initialSms.digits, error: null, spent: false };
    case "send-failed":
      return { ...s, phase: "idle", error: "send-failed" };
    case "digit": {
      if (s.phase !== "sent" || a.index < 0 || a.index >= SMS_DIGITS) {
        return s;
      }
      const ch = a.value.replace(/\D/g, "").slice(-1);
      const digits = [...s.digits];
      digits[a.index] = ch;
      return { ...s, digits };
    }
    case "check":
      return canCheck(s) ? { ...s, phase: "checking" } : s;
    case "checked": {
      if (a.outcome === "ok") return { ...s, phase: "passed", error: null };
      if (a.outcome === "wrong") return { ...blank(s), phase: "sent",
        error: "wrong", attemptsLeft: a.attemptsLeft };
      if (a.outcome === "expired") return { ...blank(s), phase: "sent",
        error: "expired", attemptsLeft: a.attemptsLeft, spent: true };
      return { ...blank(s), phase: "sent", error: "locked",
        attemptsLeft: 0, spent: true };
    }
    case "tick": {
      if (!isTicking(s)) return s;
      const expiresIn = Math.max(0, s.expiresIn - 1);
      const expired = expiresIn === 0 && s.expiresIn > 0;
      return { ...s, resendIn: Math.max(0, s.resendIn - 1), expiresIn,
        ...(expired ? { ...blank(s), error: "expired" as const,
          spent: true } : {}) };
    }
    case "reset":
      return initialSms;
  }
}

/** The audit line for a sign-in step or a switch change. */
export function smsAudit(e: { kind: "switch-on" | "switch-off" }
  | { kind: "verified" | "not-verified" }, who: string):
  { action: string; summary: string } {
  switch (e.kind) {
    case "switch-on":
      return { action: "auth.sms-code-switch",
        summary: `${who} turned on the mobile code at sign-in.` };
    case "switch-off":
      return { action: "auth.sms-code-switch",
        summary: `${who} turned off the mobile code at sign-in.` };
    case "verified":
      return { action: "auth.sms-code-verified",
        summary: `${who} signed in with a mobile code.` };
    case "not-verified":
      return { action: "auth.sms-code-failed",
        summary: `${who} did not pass the mobile code step.` };
  }
}
