import {
  type Challenge,
  type Random,
  cryptoRandom,
  expiresInSeconds,
  issueCode,
  resendAfterSeconds,
  resendWaitMs,
  verifyCode,
} from "./otp";
import type { SmsConnector } from "./sms-connector";
import { SMS_SIGNIN_ERRORS, type SmsSignInError } from "./sms-signin-errors";

/**
 * Mobile-code sign-in, as a pure service. Every dependency is injected:
 * the store, the connector, the clock (a number of milliseconds) and the
 * randomness. The plaintext code is passed to the connector and nowhere
 * else; the store, the return values and the logs never see it.
 */

/** A challenge, plus the user it was issued to. Still no plaintext. */
export interface StoredChallenge extends Challenge {
  userId: string;
  /**
   * What the code is for. Absent for a sign-in code. A confirmation code
   * (sent to a number the account holder must confirm) is "confirm", and
   * the public sign-in check refuses it, so it cannot be used to sign in.
   */
  purpose?: "confirm";
}

/**
 * Keeps challenges by id (for verify) and the latest one per user (for
 * the resend wait). `latestFor` is the one addition to the plain
 * get/put pair: without it a resend cannot be checked.
 */
export interface ChallengeStore {
  get(id: string): StoredChallenge | undefined;
  put(c: StoredChallenge): void;
  latestFor(userId: string): StoredChallenge | undefined;
}

export function createMemoryChallengeStore(): ChallengeStore {
  const byId = new Map<string, StoredChallenge>();
  const latest = new Map<string, StoredChallenge>();
  return {
    get: (id) => byId.get(id),
    put(c) {
      byId.set(c.id, c);
      // A re-put of an older challenge (verify on it) must not move the
      // per-user pointer back; only the same or a newer challenge may.
      const cur = latest.get(c.userId);
      if (cur === undefined || cur.id === c.id || c.issuedAt >= cur.issuedAt) {
        latest.set(c.userId, c);
      }
    },
    latestFor: (userId) => latest.get(userId),
  };
}

export interface SignInDeps {
  store: ChallengeStore;
  connector: SmsConnector;
  /** Milliseconds. The caller sets it; tests fix it. */
  now: number;
  /** Defaults to the OS CSPRNG (cryptoRandom). */
  random?: Random;
}

export interface SendRequest {
  userId: string;
  phone: string;
  /** The company switch. Off means nothing is sent. */
  enabledForCompany: boolean;
  /** "confirm" for a code that confirms a number (see StoredChallenge). */
  purpose?: "confirm";
}

export type SendCode = SmsSignInError | "SMS_CODE_RESEND_SOON";

export type SendOutcome =
  | {
      ok: true;
      challengeId: string;
      sentTo: string;
      resendAfterSeconds: number;
      expiresInSeconds: number;
    }
  | { ok: false; code: SendCode; resendAfterSeconds?: number };

export interface VerifyRequest {
  challengeId: string;
  /** The person signing in. A challenge issued to someone else is refused. */
  userId: string;
  code: string;
}

export type VerifyCode =
  | "SMS_CODE_WRONG"
  | "SMS_CODE_EXPIRED"
  | "SMS_CODE_LOCKED";

export type VerifyOutcome =
  | { ok: true; attemptsLeft: number }
  | { ok: false; code: VerifyCode; attemptsLeft: number };

/**
 * Hides everything but the last three digits. Separators and the plus
 * sign go too, so the length of the number does not show either.
 */
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const kept = digits.slice(-3);
  return "*".repeat(Math.max(0, digits.length - kept.length)) + kept;
}

function messageFor(code: string): string {
  return `Your sign-in code is ${code}. It expires in 5 minutes.`;
}

export async function sendSmsCode(
  deps: SignInDeps,
  req: SendRequest,
): Promise<SendOutcome> {
  if (!req.enabledForCompany) {
    return { ok: false, code: SMS_SIGNIN_ERRORS.SMS_SIGNIN_OFF };
  }
  const last = deps.store.latestFor(req.userId);
  if (last !== undefined && resendWaitMs(last, deps.now) > 0) {
    return {
      ok: false,
      code: "SMS_CODE_RESEND_SOON",
      resendAfterSeconds: resendAfterSeconds(last, deps.now),
    };
  }
  const { code, challenge } = issueCode(deps.now, deps.random);
  // Reserve the slot before the await: a second request now sees this
  // challenge in the resend check instead of racing past it.
  const stored: StoredChallenge = { ...challenge, userId: req.userId,
    ...(req.purpose === undefined ? {} : { purpose: req.purpose }) };
  deps.store.put(stored);
  try {
    await deps.connector.send(req.phone, messageFor(code));
  } catch (err) {
    // A text that never left cannot be entered: spend the code, keep the
    // slot (the resend wait still applies), and let the caller see the error.
    deps.store.put({ ...stored, usedAt: deps.now });
    throw err;
  }
  return {
    ok: true,
    challengeId: challenge.id,
    sentTo: maskPhone(req.phone),
    resendAfterSeconds: resendAfterSeconds(challenge, deps.now),
    expiresInSeconds: expiresInSeconds(challenge, deps.now),
  };
}

export function verifySmsCode(
  deps: SignInDeps,
  req: VerifyRequest,
): VerifyOutcome {
  const stored = deps.store.get(req.challengeId);
  // An unknown id gets the same answer as a wrong code: no hint.
  // A challenge issued to someone else reads the same, and does not spend
  // that person's attempts.
  if (stored === undefined || stored.userId !== req.userId) {
    return { ok: false, code: "SMS_CODE_WRONG", attemptsLeft: 0 };
  }
  const r = verifyCode(stored, req.code, deps.now);
  deps.store.put({ ...r.challenge, userId: stored.userId });
  const left = r.attemptsLeft;
  switch (r.outcome) {
    case "ok":
      return { ok: true, attemptsLeft: left };
    case "expired":
      return { ok: false, code: "SMS_CODE_EXPIRED", attemptsLeft: left };
    case "locked":
      return { ok: false, code: "SMS_CODE_LOCKED", attemptsLeft: 0 };
    // "used" and "wrong" both read as wrong: a spent code says nothing more.
    case "used":
    case "wrong":
      return { ok: false, code: "SMS_CODE_WRONG", attemptsLeft: left };
  }
}
