import type { AuditCtx } from "../../kernel/define";
import type { AuditAddition } from "../../demo/audit-state";
import {
  canSend,
  initialSms,
  smsAudit,
  smsReducer,
  type SmsState,
} from "../../shell/sms-state";
import {
  DEMO_EXPIRES_SECONDS,
  DEMO_RESEND_SECONDS,
  newDemoCode,
  type DemoCode,
} from "../../shell/sms-demo";

/**
 * The mobile-code sign-in step and its company switch, in the demo
 * store. `step` is the reducer state of the step (sms-state.ts); `code`
 * is the code the demo service last made (sms-demo.ts). The timers are
 * ticked by `signin-code-tick`, never read from a clock.
 */
export interface SignInCodeState {
  /** The company switch. Off by default. */
  enabled: boolean;
  step: SmsState;
  code: DemoCode | null;
}

export interface SignInCodeSlice {
  signInCode: SignInCodeState;
}

export const SIGNIN_CODE_INITIAL: SignInCodeSlice = {
  signInCode: { enabled: false, step: initialSms, code: null },
};

export type SignInCodeOutcome = "ok" | "wrong" | "locked" | "expired";

export type SignInCodeAction =
  | { type: "signin-code-switch"; enabled: boolean }
  | { type: "signin-code-send"; challengeId: string; code: string;
    sentTo: string }
  | { type: "signin-code-digit"; index: number; value: string }
  | { type: "signin-code-checked"; outcome: SignInCodeOutcome;
    attemptsLeft: number; code: DemoCode | null }
  | { type: "signin-code-tick" }
  | { type: "signin-code-reset" };

/** Pure: the next slice. Timers and typing never leave a trace. */
export function reduceSignInCode<S extends SignInCodeSlice>(s: S,
  a: SignInCodeAction): S {
  const sc = s.signInCode;
  const put = (next: Partial<SignInCodeState>): S =>
    ({ ...s, signInCode: { ...sc, ...next } });
  switch (a.type) {
    case "signin-code-switch":
      return a.enabled === sc.enabled ? s : put({ enabled: a.enabled });
    case "signin-code-send": {
      // A send the wait refuses changes nothing: the button is off then.
      if (!canSend(sc.step)) return s;
      const asking = smsReducer(sc.step, { type: "send" });
      const step = smsReducer(asking, { type: "sent",
        challengeId: a.challengeId, sentTo: a.sentTo,
        resendAfterSeconds: DEMO_RESEND_SECONDS,
        expiresInSeconds: DEMO_EXPIRES_SECONDS });
      return put({ step, code: newDemoCode(a.challengeId, a.code) });
    }
    case "signin-code-digit": {
      const step = smsReducer(sc.step, { type: "digit", index: a.index,
        value: a.value });
      return step === sc.step ? s : put({ step });
    }
    case "signin-code-checked": {
      const checking = smsReducer(sc.step, { type: "check" });
      if (checking.phase !== "checking") return s;
      return put({ step: smsReducer(checking, { type: "checked",
        outcome: a.outcome,
        attemptsLeft: a.attemptsLeft }), code: a.code });
    }
    case "signin-code-tick": {
      const step = smsReducer(sc.step, { type: "tick" });
      return step === sc.step ? s : put({ step });
    }
    case "signin-code-reset":
      return put({ step: initialSms, code: null });
  }
}

/**
 * One audit line per switch change, send and check. Typing and the
 * one-second timer are not decisions and write none.
 */
export function signInCodeAudit(a: SignInCodeAction, c: AuditCtx)
  : AuditAddition | null {
  const subject = { kind: "sign-in-code", id: "company",
    label: "Mobile code at sign-in" };
  const line = (e: { action: string; summary: string }) =>
    c.make(e.action, "access", subject, e.summary);
  switch (a.type) {
    case "signin-code-switch":
      return line(smsAudit({ kind: a.enabled ? "switch-on" : "switch-off" },
        c.who));
    case "signin-code-send":
      return line({ action: "auth.sms-code-sent",
        summary: `A mobile code was sent for a sign-in by ${c.who}.` });
    case "signin-code-checked":
      return line(smsAudit({ kind: a.outcome === "ok" ? "verified"
        : "not-verified" }, c.who));
    default:
      return null;
  }
}
