import { describe, expect, it } from "vitest";
import {
  CODE_TTL_MS,
  MAX_ATTEMPTS,
  RESEND_WAIT_MS,
  codeFrom,
  expiresInSeconds,
  issueCode,
  resendAfterSeconds,
  resendWaitMs,
  sameDigest,
  verifyCode,
  type Random,
} from "../src/security/otp";
import { RecordingSmsConnector } from "./helpers/sms-outbox";

const T0 = 1_700_000_000_000;

/** First draw gives the code `n` (drawn at its centre), then 0.5. */
function withCode(n: number): Random {
  let i = 0;
  return () => (i++ === 0 ? (n + 0.5) / 1_000_000 : 0.5);
}

function issued(n = 424242, now = T0) {
  return issueCode(now, withCode(n));
}

describe("codes", () => {
  it("pads to six digits, keeping leading zeros", () => {
    expect(codeFrom(withCode(123))).toBe("000123");
    expect(codeFrom(withCode(0))).toBe("000000");
    expect(codeFrom(withCode(999_999))).toBe("999999");
  });

  it("never stores the plaintext code in the challenge", () => {
    const { code, challenge } = issued(123);
    const stored = JSON.stringify(challenge);
    expect(code).toBe("000123");
    expect(Object.values(challenge)).not.toContain(code);
    expect(stored).not.toContain(`"${code}"`);
    expect(challenge.digest).toMatch(/^[0-9a-f]{64}$/);
  });

  it("uses a different salt, so equal codes give different digests", () => {
    const a = issueCode(T0, () => 0.5);
    const b = issueCode(T0, (() => {
      let i = 0;
      return () => (i++ < 2 ? 0.5 : 0.9);
    })());
    expect(a.challenge.salt).not.toBe(b.challenge.salt);
    expect(a.challenge.digest).not.toBe(b.challenge.digest);
  });

  it("rejects a random source outside [0, 1)", () => {
    expect(() => issueCode(T0, () => 1)).toThrow(RangeError);
  });
});

describe("verifyCode", () => {
  it("accepts the right code and marks the challenge used", () => {
    const { challenge } = issued(424242);
    const r = verifyCode(challenge, "424242", T0 + 1000);
    expect(r.outcome).toBe("ok");
    expect(r.challenge.usedAt).toBe(T0 + 1000);
  });

  it("accepts a code with leading zeros only in its six-digit form", () => {
    const { challenge } = issued(123);
    expect(verifyCode(challenge, "000123", T0).outcome).toBe("ok");
    expect(verifyCode(challenge, "123", T0).outcome).toBe("wrong");
  });

  it("a code works once", () => {
    const { challenge } = issued(424242);
    const first = verifyCode(challenge, "424242", T0);
    const again = verifyCode(first.challenge, "424242", T0 + 1);
    expect(again.outcome).toBe("used");
  });

  it("counts a wrong code and reports attempts left", () => {
    const { challenge } = issued(424242);
    const r = verifyCode(challenge, "000000", T0);
    expect(r.outcome).toBe("wrong");
    expect(r.attemptsLeft).toBe(MAX_ATTEMPTS - 1);
    expect(r.challenge.attempts).toBe(1);
  });

  it("rejects anything that is not six digits as wrong", () => {
    const { challenge } = issued(424242);
    expect(verifyCode(challenge, "42424", T0).outcome).toBe("wrong");
    expect(verifyCode(challenge, "42424a", T0).outcome).toBe("wrong");
    expect(verifyCode(challenge, "", T0).outcome).toBe("wrong");
  });

  it("locks after five wrong codes, even the right one then", () => {
    let c = issued(424242).challenge;
    for (let i = 1; i < MAX_ATTEMPTS; i++) {
      c = verifyCode(c, "000000", T0).challenge;
    }
    const fifth = verifyCode(c, "000000", T0);
    expect(fifth.outcome).toBe("locked");
    expect(fifth.attemptsLeft).toBe(0);
    expect(verifyCode(fifth.challenge, "424242", T0).outcome).toBe("locked");
  });

  it("does not count an expired attempt", () => {
    const { challenge } = issued(424242);
    const r = verifyCode(challenge, "000000", T0 + CODE_TTL_MS);
    expect(r.outcome).toBe("expired");
    expect(r.challenge.attempts).toBe(0);
  });
});

describe("expiry", () => {
  it("is valid one millisecond before five minutes", () => {
    const { challenge } = issued(424242);
    const r = verifyCode(challenge, "424242", T0 + CODE_TTL_MS - 1);
    expect(r.outcome).toBe("ok");
  });

  it("expires exactly at issuedAt + 5:00 (now >= issuedAt + 300000)", () => {
    expect(CODE_TTL_MS).toBe(300_000);
    const { challenge } = issued(424242);
    expect(verifyCode(challenge, "424242", T0 + 300_000).outcome)
      .toBe("expired");
  });

  it("reports whole seconds left, rounded up, and zero once expired", () => {
    const { challenge } = issued();
    expect(expiresInSeconds(challenge, T0)).toBe(300);
    expect(expiresInSeconds(challenge, T0 + 1)).toBe(300);
    expect(expiresInSeconds(challenge, T0 + 299_001)).toBe(1);
    expect(expiresInSeconds(challenge, T0 + 300_000)).toBe(0);
  });
});

describe("resend wait", () => {
  it("holds a new code for 30 seconds after the last", () => {
    const { challenge } = issued();
    expect(resendWaitMs(challenge, T0)).toBe(RESEND_WAIT_MS);
    expect(resendWaitMs(challenge, T0 + 29_999)).toBe(1);
    expect(resendWaitMs(challenge, T0 + RESEND_WAIT_MS)).toBe(0);
  });

  it("reports the wait in whole seconds, rounded up", () => {
    const { challenge } = issued();
    expect(resendAfterSeconds(challenge, T0)).toBe(30);
    expect(resendAfterSeconds(challenge, T0 + 10_500)).toBe(20);
    expect(resendAfterSeconds(challenge, T0 + 40_000)).toBe(0);
  });
});

describe("timing-safe compare", () => {
  it("matches equal digests and refuses different ones", () => {
    const { challenge } = issued(424242);
    expect(sameDigest(challenge.digest, challenge.digest)).toBe(true);
    const other = issued(424243).challenge.digest;
    expect(sameDigest(challenge.digest, other)).toBe(false);
  });

  it("refuses digests of different lengths without throwing", () => {
    expect(sameDigest("abcd", "ab")).toBe(false);
    expect(sameDigest("", "00")).toBe(false);
  });
});

describe("RecordingSmsConnector", () => {
  it("keeps the outbox and finds the last code sent to a number", async () => {
    const demo = new RecordingSmsConnector();
    await demo.send("+971501234123", "Code 111111 is your code.");
    await demo.send("+971509999999", "Code 222222 is your code.");
    await demo.send("+971501234123", "Code 000123 is your code.");
    expect(demo.lastCodeFor("+971501234123")).toBe("000123");
    expect(demo.lastCodeFor("+971500000000")).toBeNull();
    expect(demo.outbox()).toHaveLength(3);
  });
});
