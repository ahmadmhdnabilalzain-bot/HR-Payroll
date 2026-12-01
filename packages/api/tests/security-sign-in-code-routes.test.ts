import { describe, expect, it } from "vitest";
import { CODE_TTL_MS } from "../src/security/otp";
import { withTenant } from "../src/db/tenant";
import {
  loadSignInChallenges,
  signInHandle,
} from "../src/security/sign-in-code-store";
import { DemoSmsConnector } from "../src/security/sms-connector";
import type { Db } from "../src/db/db";
import { verifySmsCode } from "../src/security/sms-signin-service";
import { seedSignInChallenge } from "./helpers/security-sign-in-code-flow";
import { signInDemoOutbox } from "../src/routes/security-sign-in-code";
import { parseSignInHandle } from "../src/security/sign-in-code-store";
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
    const unknown = signInHandle(ctx.deps.keyring, s.companyId,
      "AAAAAAAAAAAAAAAAAAAAAA");
    for (const handle of [unknown, "no-dot-here", "x.y"]) {
      const r = await verify(ctx, handle, code);
      expect(r.status, handle).toBe(400);
      expect(r.body.error.code, handle).toBe("SMS_CODE_WRONG");
    }
  });

  it("a made-up handle for this company is audited as a wrong code, " +
    "with no handle or code kept", async () => {
    const ctx = await makeApp();
    const { s } = await company(ctx, "verify-audit-co");
    const { code } = await seedSignInChallenge(ctx, s.companyId, PERSON);
    const made = signInHandle(ctx.deps.keyring, s.companyId,
      "AAAAAAAAAAAAAAAAAAAAAA");
    const r = await verify(ctx, made, code);
    expect(r.status).toBe(400);
    const rows = (await auditRows(ctx, s.companyId)).filter((x) =>
      x.action === "security.sign-in-code-verify-refused");
    expect(rows).toEqual([{ action: "security.sign-in-code-verify-refused",
      data: { errorCode: "SMS_CODE_WRONG" } }]);
    const kept = JSON.stringify(rows);
    expect(kept).not.toContain(made);
    expect(kept).not.toContain(code);
  });

  it("a challenge issued to one person is not checked for another",
    async () => {
    const ctx = await makeApp();
    const { s } = await company(ctx, "owner-co");
    const { handle, code } = await seedSignInChallenge(ctx, s.companyId,
      PERSON);
    const id = challengeIdOf(ctx, handle);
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
    expect(all).not.toContain(challengeIdOf(ctx, handle));
  });
});

/** The challenge id inside a handle. Opens the seal: test-only. */
function challengeIdOf(ctx: Ctx, handle: string): string {
  const id = parseSignInHandle(ctx.deps.keyring, handle)?.challengeId;
  if (id === undefined) throw new Error("handle does not open");
  return id;
}

/** Records the SQL each transaction runs, from now on (for the lock tests). */
function captureSql(ctx: Ctx): string[] {
  const db = ctx.deps.db;
  const log: string[] = [];
  const real = db.transaction.bind(db);
  db.transaction = <T>(fn: (tx: Db) => Promise<T>) => real((tx) =>
    fn({
      query: (sql, params) => {
        log.push(sql);
        return tx.query(sql, params);
      },
      exec: (sql) => tx.exec(sql),
      transaction: (f) => tx.transaction(f),
      close: () => tx.close(),
    }));
  return log;
}

const SEND = "/v1/auth/sign-in-code";
const ANSWER = ["challengeId", "expiresInSeconds", "resendAfterSeconds"];

describe("asking for a code: one answer for every refusal", () => {
  it("switch off, no such person, no phone and a sent code all answer " +
    "200 with the same shape, and a refused handle reads as wrong",
    async () => {
      const ctx = await makeApp();
      const { s, it } = await company(ctx, "uniform-co");
      const off = await call(ctx.app, null, null, "POST", SEND,
        { userId: s.owner.userId });
      const nobody = await call(ctx.app, null, null, "POST", SEND,
        { email: "nobody-here@example.com" });
      const byEmail = await call(ctx.app, null, null, "POST", SEND,
        { email: s.owner.email });
      await call(ctx.app, it.token, s.companyId, "PUT", SETTINGS,
        { enabled: true });
      const noPhone = await call(ctx.app, null, null, "POST", SEND,
        { userId: s.owner.userId });
      const phone = "+971501000401";
      await call(ctx.app, it.token, s.companyId, "PUT",
        `/v1/security/sign-in-phones/${s.owner.userId}`, { phone });
      const sent = await call(ctx.app, null, null, "POST", SEND,
        { userId: s.owner.userId });
      for (const r of [off, nobody, byEmail, noPhone, sent]) {
        expect(r.status, r.text).toBe(200);
        expect(Object.keys(r.body).sort()).toEqual(ANSWER);
        expect(r.body.resendAfterSeconds).toBe(30);
        expect(r.body.expiresInSeconds).toBe(300);
        expect(r.text).not.toContain("sentTo");
      }
      // Each refusal with a company is audited, with its code only.
      const refused = (await auditRows(ctx, s.companyId)).filter((x) =>
        x.action === "security.sign-in-code-refused").map((x) =>
        (x.data as { status: string }).status);
      expect(refused).toEqual(["sms-signin-off", "sms-signin-off",
        "sms-signin-no-phone"]);
      // The refused handles were never stored: verify reads them as wrong.
      for (const r of [off, nobody, byEmail, noPhone]) {
        const v = await verify(ctx, r.body.challengeId, "123456");
        expect(v.status).toBe(400);
        expect(v.body.error.code).toBe("SMS_CODE_WRONG");
      }
    });
});

describe("the handle is sealed", () => {
  it("shows no company id without the key, and a tampered handle is " +
    "wrong", async () => {
    const ctx = await makeApp();
    const { s, it } = await company(ctx, "sealed-co");
    await call(ctx.app, it.token, s.companyId, "PUT", SETTINGS,
      { enabled: true });
    await call(ctx.app, it.token, s.companyId, "PUT",
      `/v1/security/sign-in-phones/${s.owner.userId}`,
      { phone: "+971501000601" });
    const r = await call(ctx.app, null, null, "POST", SEND,
      { userId: s.owner.userId });
    expect(r.status).toBe(200);
    const handle: string = r.body.challengeId;
    // Neither the handle nor its raw bytes (read as base64) carries the
    // company id: only the key opens it.
    expect(handle).not.toContain(s.companyId);
    for (const enc of ["base64", "base64url"] as const) {
      expect(Buffer.from(handle, enc).toString("latin1"))
        .not.toContain(s.companyId);
    }
    expect(parseSignInHandle(ctx.deps.keyring, handle)?.companyId)
      .toBe(s.companyId);

    // A tampered handle does not open, so verify reads it as wrong.
    const at = handle.length - 6;
    const flipped = handle.slice(0, at) +
      (handle[at] === "A" ? "B" : "A") + handle.slice(at + 1);
    const v = await verify(ctx, flipped, "123456");
    expect(v.status).toBe(400);
    expect(v.body.error.code).toBe("SMS_CODE_WRONG");
  });
});

describe("the send lock", () => {
  it("takes an advisory lock on the person before the resend check, " +
    "and a second send inside 30 seconds is texted nothing", async () => {
    const ctx = await makeApp();
    const { s, it } = await company(ctx, "lock-send-co");
    await call(ctx.app, it.token, s.companyId, "PUT", SETTINGS,
      { enabled: true });
    const phone = "+971501000501";
    await call(ctx.app, it.token, s.companyId, "PUT",
      `/v1/security/sign-in-phones/${s.owner.userId}`, { phone });
    const sql = captureSql(ctx);
    const first = await call(ctx.app, null, null, "POST", SEND,
      { userId: s.owner.userId });
    expect(first.status).toBe(200);
    const lockAt = sql.findIndex((q) => q.includes("pg_advisory_xact_lock"));
    const readAt = sql.findIndex((q) => q.includes(
      "FROM security_sign_in_challenges"));
    expect(lockAt).toBeGreaterThanOrEqual(0);
    expect(readAt).toBeGreaterThan(lockAt);

    // Sequential, not concurrent: the second call sees the first's
    // challenge, so the answer is the refusal shape and no text leaves.
    const second = await call(ctx.app, null, null, "POST", SEND,
      { userId: s.owner.userId });
    expect(second.status).toBe(200);
    expect(second.body.challengeId).not.toBe(first.body.challengeId);
    expect(signInDemoOutbox.outbox().filter((m) => m.to === phone))
      .toHaveLength(1);
  });
});

describe("checking a code under a row lock", () => {
  it("reads the challenge FOR UPDATE, and the attempts are kept in " +
    "order", async () => {
    const ctx = await makeApp();
    const { s } = await company(ctx, "lock-verify-co");
    const { handle, code } = await seedSignInChallenge(ctx, s.companyId,
      PERSON);
    const wrong = code === "000000" ? "111111" : "000000";
    const sql = captureSql(ctx);
    const a = await verify(ctx, handle, wrong);
    expect(a.body.error.detail).toEqual({ attemptsLeft: "4" });
    expect(sql.some((q) => q.includes("FOR UPDATE"))).toBe(true);
    // Sequential: the second wrong code sees the first one's attempt.
    const b = await verify(ctx, handle, wrong);
    expect(b.body.error.detail).toEqual({ attemptsLeft: "3" });
  });
});

describe("setting a phone for someone outside the company", () => {
  it("is 404 NOT_FOUND, and the refusal is audited with its code only",
    async () => {
      const ctx = await makeApp();
      const { s, it } = await company(ctx, "phone-miss-co");
      const phone = "+971501000701";
      const r = await call(ctx.app, it.token, s.companyId, "PUT",
        `/v1/security/sign-in-phones/${OTHER_PERSON}`, { phone });
      expect(r.status, r.text).toBe(404);
      expect(r.body.error.code).toBe("NOT_FOUND");
      expect(r.text).not.toContain(phone);
      const rows = (await auditRows(ctx, s.companyId)).filter((x) =>
        x.action === "security.sign-in-phone-refused");
      expect(rows).toEqual([{ action: "security.sign-in-phone-refused",
        data: { errorCode: "NOT_FOUND" } }]);
      expect(JSON.stringify(rows)).not.toContain(phone);
    });
});

describe("sending a code to a phone on file", () => {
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
    expect(Object.keys(r.body).sort()).toEqual(ANSWER);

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
