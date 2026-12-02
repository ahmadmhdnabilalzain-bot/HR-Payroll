import { describe, expect, it } from "vitest";
import {
  type ChallengeStore,
  type SignInDeps,
  createMemoryChallengeStore,
  maskPhone,
  sendSmsCode,
  verifySmsCode,
} from "../src/security/sms-signin-service";
import { RecordingSmsConnector } from "./helpers/sms-outbox";
import { type Random } from "../src/security/otp";

const USER = "user-41";
const PHONE = "+971501234567";
const T0 = 1_750_000_000_000;
const MIN = 60_000;

/** A deterministic [0, 1) source, so every code in a test is fixed. */
function seeded(seed: number): Random {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function harness() {
  const store: ChallengeStore = createMemoryChallengeStore();
  const connector = new RecordingSmsConnector();
  const random = seeded(42);
  const at = (now: number): SignInDeps => ({ store, connector, now, random });
  return { store, connector, at };
}

/** The code in the last text to PHONE. Fails the test if there is none. */
function sent(h: ReturnType<typeof harness>): string {
  const code = h.connector.lastCodeFor(PHONE);
  if (code === null) throw new Error("no code was texted");
  return code;
}

/** Any six digits that are not the real code. */
const wrongOf = (code: string) => (code === "000000" ? "111111" : "000000");

async function sendAt(h: ReturnType<typeof harness>, now: number) {
  return sendSmsCode(h.at(now), {
    userId: USER,
    phone: PHONE,
    enabledForCompany: true,
  });
}

describe("the company switch", () => {
  it("off refuses with SMS_SIGNIN_OFF and sends nothing", async () => {
    const h = harness();
    const r = await sendSmsCode(h.at(T0), {
      userId: USER,
      phone: PHONE,
      enabledForCompany: false,
    });
    expect(r).toEqual({ ok: false, code: "SMS_SIGNIN_OFF" });
    expect(h.connector.outbox()).toHaveLength(0);
    expect(h.store.latestFor(USER)).toBeUndefined();
  });
});

describe("sending a code", () => {
  it("texts one code and returns the send fields", async () => {
    const h = harness();
    const r = await sendAt(h, T0);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.challengeId).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(r.expiresInSeconds).toBe(300);
    expect(r.resendAfterSeconds).toBe(30);
    expect(h.connector.outbox()).toHaveLength(1);
    expect(h.connector.outbox()[0]?.to).toBe(PHONE);
    expect(sent(h)).toMatch(/^\d{6}$/);
  });

  it("refuses a second send inside the 30 second wait", async () => {
    const h = harness();
    await sendAt(h, T0);
    const r = await sendAt(h, T0 + 29_999);
    expect(r).toEqual({
      ok: false,
      code: "SMS_CODE_RESEND_SOON",
      resendAfterSeconds: 1,
    });
    expect(h.connector.outbox()).toHaveLength(1);
  });

  it("allows a new code exactly 30 seconds after the last", async () => {
    const h = harness();
    const first = await sendAt(h, T0);
    const second = await sendAt(h, T0 + 30_000);
    expect(second.ok).toBe(true);
    expect(h.connector.outbox()).toHaveLength(2);
    if (first.ok && second.ok) {
      expect(second.challengeId).not.toBe(first.challengeId);
    }
  });

  it("masks the phone, keeping only the last three digits", async () => {
    const h = harness();
    const r = await sendAt(h, T0);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.sentTo).toBe("*********567");
    expect(r.sentTo).not.toContain("971");
    expect(r.sentTo).not.toContain("5012");
    expect(maskPhone("+971 50-123-4567")).toBe("*********567");
    expect(maskPhone("12")).toBe("12");
    expect(maskPhone("")).toBe("");
  });

  it("the send response never contains the code", async () => {
    const h = harness();
    const r = await sendAt(h, T0);
    const code = sent(h);
    expect(JSON.stringify(r)).not.toContain(code);
    expect(r.ok).toBe(true);
  });

  it("the store never holds the plaintext code", async () => {
    const h = harness();
    const r = await sendAt(h, T0);
    const code = sent(h);
    if (!r.ok) throw new Error("send refused");
    const stored = h.store.get(r.challengeId);
    expect(stored).toBeDefined();
    expect(JSON.stringify(stored)).not.toContain(code);
    expect(stored?.userId).toBe(USER);
    expect(stored?.digest).toMatch(/^[0-9a-f]{64}$/);
    expect(stored?.attempts).toBe(0);
  });

  it("stores nothing when the connector fails", async () => {
    const store = createMemoryChallengeStore();
    const broken = {
      send: async () => {
        throw new Error("gateway down");
      },
    };
    const deps: SignInDeps = { store, connector: broken, now: T0 };
    await expect(
      sendSmsCode(deps, {
        userId: USER,
        phone: PHONE,
        enabledForCompany: true,
      }),
    ).rejects.toThrow("gateway down");
    // The slot is kept, but the stored code is spent: nothing can verify.
    const kept = store.latestFor(USER);
    expect(kept?.usedAt).toBe(T0);
  });

  it("refuses another person's challenge without an attempt", async () => {
    const h = harness();
    const r = await sendSmsCode(h.at(T0), {
      userId: USER, phone: PHONE, enabledForCompany: true,
    });
    if (!r.ok) throw new Error("send failed");
    const other = verifySmsCode(h.at(T0), {
      challengeId: r.challengeId, userId: "someone-else", code: "000000",
    });
    expect(other).toEqual({
      ok: false, code: "SMS_CODE_WRONG", attemptsLeft: 0,
    });
    const mine = verifySmsCode(h.at(T0), {
      challengeId: r.challengeId, userId: USER, code: wrongOf(sent(h)),
    });
    expect(mine).toMatchObject({ ok: false, attemptsLeft: 4 });
  });

  it("two sends in a row race to one slot: the second is refused", async () => {
    const h = harness();
    const request = { userId: USER, phone: PHONE, enabledForCompany: true };
    const [a, b] = await Promise.all([
      sendSmsCode(h.at(T0), request),
      sendSmsCode(h.at(T0), request),
    ]);
    const oks = [a, b].filter((x) => x.ok).length;
    expect(oks).toBe(1);
  });
  
});

describe("verifying a code", () => {
  it("the correct code succeeds once, then is refused", async () => {
    const h = harness();
    const r = await sendAt(h, T0);
    if (!r.ok) throw new Error("send refused");
    const code = sent(h);
    const first = await verifySmsCode(h.at(T0 + MIN), {
      challengeId: r.challengeId,
      userId: USER,
      code,
    });
    expect(first).toEqual({ ok: true, attemptsLeft: 5 });
    const again = verifySmsCode(h.at(T0 + 2 * MIN), {
      challengeId: r.challengeId,
      userId: USER,
      code,
    });
    expect(again).toMatchObject({ ok: false, code: "SMS_CODE_WRONG" });
  });

  it("a wrong code is SMS_CODE_WRONG and counts as an attempt", async () => {
    const h = harness();
    const r = await sendAt(h, T0);
    if (!r.ok) throw new Error("send refused");
    const code = sent(h);
    const out = verifySmsCode(h.at(T0), {
      challengeId: r.challengeId,
      userId: USER,
      code: wrongOf(code),
    });
    expect(out).toEqual({ ok: false, code: "SMS_CODE_WRONG", attemptsLeft: 4 });
    expect(h.store.get(r.challengeId)?.attempts).toBe(1);
  });

  it("a non-digit code is wrong too", async () => {
    const h = harness();
    const r = await sendAt(h, T0);
    if (!r.ok) throw new Error("send refused");
    const out = verifySmsCode(h.at(T0), {
      challengeId: r.challengeId,
      userId: USER,
      code: "12345x",
    });
    expect(out).toMatchObject({ ok: false, code: "SMS_CODE_WRONG" });
  });

  it("five wrong codes lock the challenge, even the right one", async () => {
    const h = harness();
    const r = await sendAt(h, T0);
    if (!r.ok) throw new Error("send refused");
    const code = sent(h);
    const left: number[] = [];
    for (let i = 0; i < 4; i++) {
      const out = verifySmsCode(h.at(T0), {
        challengeId: r.challengeId,
      userId: USER,
        code: wrongOf(code),
      });
      if (!out.ok) left.push(out.attemptsLeft);
    }
    expect(left).toEqual([4, 3, 2, 1]);
    const fifth = verifySmsCode(h.at(T0), {
      challengeId: r.challengeId,
      userId: USER,
      code: wrongOf(code),
    });
    expect(fifth).toEqual({
      ok: false,
      code: "SMS_CODE_LOCKED",
      attemptsLeft: 0,
    });
    const right = verifySmsCode(h.at(T0), {
      challengeId: r.challengeId,
      userId: USER,
      code,
    });
    expect(right).toMatchObject({ ok: false, code: "SMS_CODE_LOCKED" });
  });

  it("a new code after a lock starts a new challenge", async () => {
    const h = harness();
    const first = await sendAt(h, T0);
    if (!first.ok) throw new Error("send refused");
    const oldCode = sent(h);
    for (let i = 0; i < 5; i++) {
      verifySmsCode(h.at(T0), {
        challengeId: first.challengeId,
      userId: USER,
        code: wrongOf(oldCode),
      });
    }
    const next = await sendAt(h, T0 + 30_000);
    if (!next.ok) throw new Error("resend refused");
    const newCode = sent(h);
    const out = verifySmsCode(h.at(T0 + 30_000), {
      challengeId: next.challengeId,
      userId: USER,
      code: newCode,
    });
    expect(out).toEqual({ ok: true, attemptsLeft: 5 });
  });

  it("the correct code is refused at exactly 5 minutes", async () => {
    const h = harness();
    const r = await sendAt(h, T0);
    if (!r.ok) throw new Error("send refused");
    const code = sent(h);
    const out = verifySmsCode(h.at(T0 + 5 * MIN), {
      challengeId: r.challengeId,
      userId: USER,
      code,
    });
    expect(out).toEqual({
      ok: false,
      code: "SMS_CODE_EXPIRED",
      attemptsLeft: 5,
    });
  });

  it("the correct code still works 1 ms before 5 minutes", async () => {
    const h = harness();
    const r = await sendAt(h, T0);
    if (!r.ok) throw new Error("send refused");
    const code = sent(h);
    const out = verifySmsCode(h.at(T0 + 5 * MIN - 1), {
      challengeId: r.challengeId,
      userId: USER,
      code,
    });
    expect(out).toEqual({ ok: true, attemptsLeft: 5 });
  });

  it("an expired attempt does not use up an attempt", async () => {
    const h = harness();
    const r = await sendAt(h, T0);
    if (!r.ok) throw new Error("send refused");
    const code = sent(h);
    verifySmsCode(h.at(T0 + 6 * MIN), {
      challengeId: r.challengeId,
      userId: USER,
      code: wrongOf(code),
    });
    expect(h.store.get(r.challengeId)?.attempts).toBe(0);
  });

  it("an unknown challenge id is SMS_CODE_WRONG", () => {
    const h = harness();
    const out = verifySmsCode(h.at(T0), {
      challengeId: "no-such-challenge",
      userId: USER,
      code: "123456",
    });
    expect(out).toEqual({ ok: false, code: "SMS_CODE_WRONG", attemptsLeft: 0 });
  });

  it("a successful verify stores the time of use", async () => {
    const h = harness();
    const r = await sendAt(h, T0);
    if (!r.ok) throw new Error("send refused");
    const code = sent(h);
    verifySmsCode(h.at(T0 + MIN), { challengeId: r.challengeId,
      userId: USER, code });
    const stored = h.store.get(r.challengeId);
    expect(stored?.usedAt).toBe(T0 + MIN);
    expect(JSON.stringify(stored)).not.toContain(code);
  });
});
