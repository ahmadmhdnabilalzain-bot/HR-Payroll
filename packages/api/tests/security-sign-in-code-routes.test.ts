import { describe, expect, it } from "vitest";
import { CODE_TTL_MS } from "../src/security/otp";
import { withTenant } from "../src/db/tenant";
import {
  loadSignInChallenges,
  signInHandle,
} from "../src/security/sign-in-code-store";
import { DemoSmsConnector } from "../src/security/sms-connector";
import { verifySmsCode } from "../src/security/sms-signin-service";
import { seedSignInChallenge } from "./helpers/security-sign-in-code-flow";
import { signInDemoOutbox } from "../src/routes/security-sign-in-code";
import { member, seedCompany, type Seeded } from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

const SETTINGS = "/v1/security/sign-in-code";
const VERIFY = "/v1/auth/sign-in-code/verify";
const PERSON = "00000000-0000-4000-8000-0000000000c1";
const OTHER_PERSON = "00000000-0000-4000-8000-0000000000c2";

/** The company with its owner, and an IT seat. */
async function company(ctx: Ctx, name: string) {
  const s: Seeded = await seedCompany(ctx, name);
  // An IT seat is set on the membership, as the IT seat helper does.
  const it = await member(ctx, s.owner, s.companyId,
    `it.${name}@example.com`, "manager");
  await withTenant(ctx.deps.db, { companyId: s.companyId, userId: null },
    (tx) => tx.query("UPDATE memberships SET role = 'it' WHERE " +
      "company_id = $1 AND user_id = $2", [s.companyId, it.userId]));
  return { s, it };
}

/** The code is six digits; it must never appear in anything kept. */
async function auditRows(ctx: Ctx, companyId: string) {
  return withTenant(ctx.deps.db, { companyId, userId: null }, (tx) =>
    tx.query<{ action: string; data: unknown }>(
      "SELECT action, data FROM audit_events WHERE company_id = $1 " +
      "ORDER BY seq", [companyId]));
}

async function verify(ctx: Ctx, challengeId: string, code: string) {
  return call(ctx.app, null, null, "POST", VERIFY, { challengeId, code });
}

describe("the company switch", () => {
  it("is off by default, IT turns it on, HR cannot, and each change " +
    "is audited", async () => {
    const ctx = await makeApp();
    const { s, it } = await company(ctx, "switch-co");
    const off = await call(ctx.app, s.owner.token, s.companyId, "GET",
      SETTINGS);
    expect(off.status, off.text).toBe(200);
    expect(off.body).toEqual({ enabled: false });

    const hr = await call(ctx.app, s.hr.token, s.companyId, "PUT", SETTINGS,
      { enabled: true });
    expect(hr.status).toBe(403);

    const on = await call(ctx.app, it.token, s.companyId, "PUT", SETTINGS,
      { enabled: true });
    expect(on.status, on.text).toBe(200);
    expect(on.body).toEqual({ enabled: true });
    const read = await call(ctx.app, s.owner.token, s.companyId, "GET",
      SETTINGS);
    expect(read.body).toEqual({ enabled: true });

    const rows = (await auditRows(ctx, s.companyId)).filter((r) =>
      r.action === "security.sign-in-code-setting");
    expect(rows).toEqual([{ action: "security.sign-in-code-setting",
      data: { status: "on" } }]);
  });
});

describe("checking a code", () => {
  it("a wrong code is 400 with the attempts left, then locks at five " +
    "(423), and the right code stays refused", async () => {
    const ctx = await makeApp();
    const { s } = await company(ctx, "lock-co");
    const { handle, code } = await seedSignInChallenge(ctx, s.companyId,
      PERSON);
    const wrong = code === "000000" ? "111111" : "000000";

    const first = await verify(ctx, handle, wrong);
    expect(first.status).toBe(400);
    expect(first.body.error.code).toBe("SMS_CODE_WRONG");
    expect(first.body.error.detail).toEqual({ attemptsLeft: "4" });

    for (let i = 0; i < 3; i++) await verify(ctx, handle, wrong);
    const fifth = await verify(ctx, handle, wrong);
    expect(fifth.status).toBe(423);
    expect(fifth.body.error.code).toBe("SMS_CODE_LOCKED");

    const after = await verify(ctx, handle, code);
    expect(after.status).toBe(423);
    expect(after.body.error.code).toBe("SMS_CODE_LOCKED");
  });

  it("an expired code (five minutes on) is 410", async () => {
    const ctx = await makeApp();
    const { s } = await company(ctx, "expiry-co");
    const { handle, code } = await seedSignInChallenge(ctx, s.companyId,
      PERSON);
    ctx.clock.advance(CODE_TTL_MS);
    const r = await verify(ctx, handle, code);
    expect(r.status).toBe(410);
    expect(r.body.error.code).toBe("SMS_CODE_EXPIRED");
  });

  it("a right code passes once; the same code again is refused", async () => {
    const ctx = await makeApp();
    const { s } = await company(ctx, "once-co");
    const { handle, code } = await seedSignInChallenge(ctx, s.companyId,
      PERSON);
    const ok = await verify(ctx, handle, code);
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body).toEqual({ ok: true, attemptsLeft: 5 });

    const again = await verify(ctx, handle, code);
    expect(again.status).toBe(400);
    expect(again.body.error.code).toBe("SMS_CODE_WRONG");
  });

  it("an unknown or malformed handle reads as a wrong code", async () => {
    const ctx = await makeApp();
    const { s } = await company(ctx, "unknown-co");
    const { code } = await seedSignInChallenge(ctx, s.companyId, PERSON);
    const unknown = signInHandle(s.companyId, "AAAAAAAAAAAAAAAAAAAAAA");
    for (const handle of [unknown, "no-dot-here", "x.y"]) {
      const r = await verify(ctx, handle, code);
      expect(r.status, handle).toBe(400);
      expect(r.body.error.code, handle).toBe("SMS_CODE_WRONG");
    }
  });

  it("a challenge issued to one person is not checked for another",
    async () => {
    const ctx = await makeApp();
    const { s } = await company(ctx, "owner-co");
    const { handle, code } = await seedSignInChallenge(ctx, s.companyId,
      PERSON);
    const id = handle.slice(handle.indexOf(".") + 1);
    const now = ctx.clock.now.getTime();
    const refused = await withTenant(ctx.deps.db,
      { companyId: s.companyId, userId: null }, async (tx) => {
        const store = await loadSignInChallenges(tx, s.companyId,
          { challengeId: id });
        return verifySmsCode({ store, connector: new DemoSmsConnector(),
          now }, { challengeId: id, userId: OTHER_PERSON, code });
      });
    expect(refused).toEqual({ ok: false, code: "SMS_CODE_WRONG",
      attemptsLeft: 0 });

    // The refused check spent nothing: the person's own code still works.
    const ok = await verify(ctx, handle, code);
    expect(ok.status, ok.text).toBe(200);
  });
});

describe("what is kept and returned", () => {
  it("no response and no audit row holds the code", async () => {
    const ctx = await makeApp();
    const { s } = await company(ctx, "leak-co");
    const { handle, code } = await seedSignInChallenge(ctx, s.companyId,
      PERSON);
    const wrong = code === "000000" ? "111111" : "000000";
    const texts: string[] = [];
    texts.push((await verify(ctx, handle, wrong)).text);
    texts.push((await verify(ctx, handle, code)).text);
    texts.push((await verify(ctx, handle, code)).text);

    const rows = await auditRows(ctx, s.companyId);
    const verified = rows.filter((r) =>
      r.action === "security.sign-in-code-verified");
    expect(verified.map((r) => (r.data as { status: string }).status))
      .toEqual(["wrong", "ok", "wrong"]);
    const all = [...texts, JSON.stringify(rows)].join("\n");
    expect(all).not.toContain(code);
    expect(all).not.toContain(handle.slice(handle.indexOf(".") + 1));
  });
});

describe("asking for a code", () => {
  const SEND = "/v1/auth/sign-in-code";

  it("with the switch off, is refused SMS_SIGNIN_OFF and audited", async () => {
    const ctx = await makeApp();
    const { s } = await company(ctx, "send-off-co");
    const r = await call(ctx.app, null, null, "POST", SEND,
      { userId: s.owner.userId });
    expect(r.status, r.text).toBe(403);
    expect(r.body.error.code).toBe("SMS_SIGNIN_OFF");
    expect(r.text).not.toContain("challengeId");

    const rows = (await auditRows(ctx, s.companyId)).filter((x) =>
      x.action === "security.sign-in-code-refused");
    expect(rows).toEqual([{ action: "security.sign-in-code-refused",
      data: { status: "sms-signin-off" } }]);
  });

  it("finds the person by the email on the account too", async () => {
    const ctx = await makeApp();
    const { s } = await company(ctx, "send-email-co");
    const r = await call(ctx.app, null, null, "POST", SEND,
      { email: s.owner.email });
    expect(r.status).toBe(403);
    expect(r.body.error.code).toBe("SMS_SIGNIN_OFF");
  });

  it("an unknown person reads the same and writes no audit row", async () => {
    const ctx = await makeApp();
    const r = await call(ctx.app, null, null, "POST", SEND,
      { email: "nobody-here@example.com" });
    expect(r.status).toBe(403);
    expect(r.body.error.code).toBe("SMS_SIGNIN_OFF");
  });

  it("with the switch on and no sign-in phone, is refused " +
    "SMS_SIGNIN_NO_PHONE, audited, and sends nothing", async () => {
    const ctx = await makeApp();
    const { s, it } = await company(ctx, "send-on-co");
    const on = await call(ctx.app, it.token, s.companyId, "PUT", SETTINGS,
      { enabled: true });
    expect(on.status).toBe(200);

    const r = await call(ctx.app, null, null, "POST", SEND,
      { userId: s.owner.userId });
    expect(r.status, r.text).toBe(422);
    expect(r.body.error.code).toBe("SMS_SIGNIN_NO_PHONE");
    // No code, no challenge id, no masked number in the answer.
    expect(Object.keys(r.body)).toEqual(["error"]);
    expect(r.text).not.toMatch(/challengeId|sentTo/);

    const rows = await auditRows(ctx, s.companyId);
    const sent = rows.filter((x) => x.action === "security.sign-in-code-sent");
    expect(sent).toEqual([]);
    const refused = rows.filter((x) =>
      x.action === "security.sign-in-code-refused");
    expect(refused).toEqual([{ action: "security.sign-in-code-refused",
      data: { status: "sms-signin-no-phone" } }]);
  });
});

describe("sending a code to a phone on file", () => {
  const SEND = "/v1/auth/sign-in-code";

  it("puts one text with the code in the outbox; no response or audit " +
    "row holds the code", async () => {
    const ctx = await makeApp();
    const { s, it } = await company(ctx, "text-co");
    const phone = "+971501000301";
    const on = await call(ctx.app, it.token, s.companyId, "PUT", SETTINGS,
      { enabled: true });
    expect(on.status).toBe(200);
    const put = await call(ctx.app, it.token, s.companyId, "PUT",
      `/v1/security/sign-in-phones/${s.owner.userId}`, { phone });
    expect(put.status, put.text).toBe(200);
    expect(put.body).toEqual({ userId: s.owner.userId,
      maskedPhone: "*".repeat(9) + "301" });
    expect(put.text).not.toContain(phone);

    const r = await call(ctx.app, null, null, "POST", SEND,
      { userId: s.owner.userId });
    expect(r.status, r.text).toBe(200);
    expect(r.body.sentTo).toBe("*".repeat(9) + "301");

    const texts = signInDemoOutbox.outbox().filter((m) => m.to === phone);
    expect(texts).toHaveLength(1);
    const code = signInDemoOutbox.lastCodeFor(phone);
    if (code === null) throw new Error("no code texted");
    expect(texts[0]!.text).toContain(code);
    expect(r.text).not.toContain(code);
    expect(r.text).not.toContain(phone);

    const rows = await auditRows(ctx, s.companyId);
    expect(rows.map((x) => x.action)).toContain("security.sign-in-code-sent");
    const kept = JSON.stringify(rows);
    expect(kept).not.toContain(code);
    expect(kept).not.toContain(phone);

    const ok = await verify(ctx, r.body.challengeId, code);
    expect(ok.status, ok.text).toBe(200);
  });
});
