import { describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { confirmSignInPhone } from "./helpers/security-sign-in-code-flow";
import { member, seedCompany, type Seeded } from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

/**
 * IT clears a member's sign-in phone. After the clear the code method is
 * off for that person: no text is sent to the number, and the person
 * cannot confirm it. The answer and the audit row show no number beyond
 * its last two digits, and only the seat named it can clear (IT).
 */
type Ctx = Awaited<ReturnType<typeof makeApp>>;
const PHONE = "+971501000401";
const SWITCH = "/v1/security/sign-in-code";
const SEND = "/v1/auth/sign-in-code";
const CLEAR = (id: string) => `/v1/security/sign-in-phones/${id}/clear`;

async function itSeat(ctx: Ctx, s: Seeded, email: string) {
  const it = await member(ctx, s.owner, s.companyId, email, "manager");
  await withTenant(ctx.deps.db, { companyId: s.companyId, userId: null },
    (tx) => tx.query("UPDATE memberships SET role = 'it' WHERE " +
      "company_id = $1 AND user_id = $2", [s.companyId, it.userId]));
  return it;
}

/** A company with the code switch on and the owner's number confirmed. */
async function confirmedCompany(ctx: Ctx, name: string) {
  const s = await seedCompany(ctx, name);
  const it = await itSeat(ctx, s, `it.${name}@example.com`);
  const on = await call(ctx.app, it.token, s.companyId, "PUT", SWITCH,
    { enabled: true });
  expect(on.status, on.text).toBe(200);
  const put = await call(ctx.app, it.token, s.companyId, "PUT",
    `/v1/security/sign-in-phones/${s.owner.userId}`, { phone: PHONE });
  expect(put.status, put.text).toBe(200);
  await confirmSignInPhone(ctx, s.owner.token, s.companyId, PHONE);
  return { s, it };
}

const phoneRowOf = (ctx: Ctx, companyId: string, userId: string) =>
  withTenant(ctx.deps.db, { companyId, userId: null }, (tx) =>
    tx.query<{ phone_enc: string | null; confirmed_at: string | null }>(
      "SELECT phone_enc, confirmed_at FROM security_sign_in_phones " +
      "WHERE company_id = $1 AND user_id = $2", [companyId, userId]));

const auditRowsOf = (ctx: Ctx, companyId: string) =>
  withTenant(ctx.deps.db, { companyId, userId: null }, (tx) =>
    tx.query<{ action: string; data: unknown }>(
      "SELECT action, data FROM audit_events WHERE company_id = $1 " +
      "AND action LIKE 'security.sign-in-phone%'", [companyId]));

describe("IT clears a member's sign-in phone", () => {
  it("answers with the last two digits only, and turns the code " +
    "method off for that person", async () => {
    const ctx = await makeApp();
    const { s, it } = await confirmedCompany(ctx, "clear-off");
    // The confirmation text was just sent: wait out the resend window, so
    // the next code is a real send (not a silent refusal).
    ctx.clock.advance(31_000);
    const before = ctx.sms.outbox().length;
    const sent = await call(ctx.app, null, null, "POST", SEND,
      { userId: s.owner.userId });
    expect(sent.status).toBe(200);
    expect(ctx.sms.outbox().length).toBe(before + 1);
    ctx.clock.advance(31_000);
    const cleared = await call(ctx.app, it.token, s.companyId, "POST",
      CLEAR(s.owner.userId));
    expect(cleared.status, cleared.text).toBe(200);
    expect(cleared.body).toEqual({ userId: s.owner.userId,
      maskedPhone: "**********01" });
    expect(cleared.text).not.toContain("50100040");
    const afterSend = ctx.sms.outbox().length;
    const refused = await call(ctx.app, null, null, "POST", SEND,
      { userId: s.owner.userId });
    expect(refused.status).toBe(200);
    expect(ctx.sms.outbox().length).toBe(afterSend);
  });

  it("holds no number afterwards, and the person cannot confirm it",
    async () => {
      const ctx = await makeApp();
      const { s, it } = await confirmedCompany(ctx, "clear-row");
      const cleared = await call(ctx.app, it.token, s.companyId, "POST",
        CLEAR(s.owner.userId));
      expect(cleared.status, cleared.text).toBe(200);
      const [row] = await phoneRowOf(ctx, s.companyId, s.owner.userId);
      expect(row).toEqual({ phone_enc: null, confirmed_at: null });
      const asked = await call(ctx.app, s.owner.token, s.companyId, "POST",
        "/v1/me/sign-in-phone/code");
      expect(asked.status).toBe(404);
      expect(asked.body.error.code).toBe("NOT_FOUND");
    });

  it("writes an audit row that holds no number", async () => {
    const ctx = await makeApp();
    const { s, it } = await confirmedCompany(ctx, "clear-audit");
    await call(ctx.app, it.token, s.companyId, "POST",
      CLEAR(s.owner.userId));
    const rows = await auditRowsOf(ctx, s.companyId);
    const cleared = rows.filter((r) =>
      r.action === "security.sign-in-phone-cleared");
    expect(cleared).toHaveLength(1);
    const text = JSON.stringify(rows);
    expect(text).not.toContain("50100040");
    expect(text).not.toContain("+971");
  });

  it("is refused to every seat but IT", async () => {
    const ctx = await makeApp();
    const { s } = await confirmedCompany(ctx, "clear-role");
    for (const token of [s.owner.token, s.hr.token]) {
      const r = await call(ctx.app, token, s.companyId, "POST",
        CLEAR(s.owner.userId));
      expect(r.status).toBe(403);
    }
    const [row] = await phoneRowOf(ctx, s.companyId, s.owner.userId);
    expect(row!.phone_enc).not.toBeNull();
  });

  it("answers NOT_FOUND when there is no number to clear", async () => {
    const ctx = await makeApp();
    const s = await seedCompany(ctx, "clear-none");
    const it = await itSeat(ctx, s, "it.clear-none@example.com");
    const r = await call(ctx.app, it.token, s.companyId, "POST",
      CLEAR(s.owner.userId));
    expect(r.status).toBe(404);
    expect(r.body.error.code).toBe("NOT_FOUND");
  });

  it("a number proposed again after a clear waits for confirmation",
    async () => {
      const ctx = await makeApp();
      const { s, it } = await confirmedCompany(ctx, "clear-again");
      await call(ctx.app, it.token, s.companyId, "POST",
        CLEAR(s.owner.userId));
      const put = await call(ctx.app, it.token, s.companyId, "PUT",
        `/v1/security/sign-in-phones/${s.owner.userId}`,
        { phone: "+971501000402" });
      expect(put.status, put.text).toBe(200);
      const [row] = await phoneRowOf(ctx, s.companyId, s.owner.userId);
      expect(row!.confirmed_at).toBeNull();
      expect(row!.phone_enc).not.toBeNull();
    });
});
