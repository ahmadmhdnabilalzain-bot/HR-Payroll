import { randomUUID } from "node:crypto";
import {
  FINANCE_DEFAULTS,
  type FinanceGrant,
  type FinanceSettings,
} from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { applyFinanceSettings } from "../src/ledger/module";
import {
  addOwner,
  march,
  postRun,
  seedCompany,
  type Seeded,
  type SeedUser,
} from "./helpers/seed";
import { call, login, makeApp, PASSWORD } from "./helpers/test-app";

const SETTINGS: FinanceSettings = { ...FINANCE_DEFAULTS.bank,
  entities: [{ code: "MAIN", name: "Main entity", nameAr: null,
    mode: "sub-ledger", fiscalYearStart: 1, vatTaxYearEnd: null,
    lockPolicy: "strict", glExportTarget: null,
    apportionmentMethod: null, extMap: {} }] };

/**
 * The finance routes end to end, as the spine, grants and step-up
 * decide: who can read, a manual journal through prepare, approval and
 * post, a two-person period close, and the pay stream from an approved
 * pay run to a masked journal.
 */
describe("ledger routes", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let s: Seeded;
  let owner2: SeedUser;
  let entity: string;
  const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  const q = (p: string) => `${p}?entityId=${entity}`;
  const give = async (u: SeedUser, ...grants: FinanceGrant[]) => {
    for (const g of grants) {
      const id = randomUUID();
      await ctx.deps.db.query(
        `INSERT INTO finance_grants (id, company_id, entity_id, user_id,
           grant_name, expires_at, proposed_by, proposed_at)
         VALUES ($1, $2, $3, $4, $5, '2027-01-01T00:00:00Z', $6, $7)`,
        [id, s.companyId, entity, u.userId, g, randomUUID(),
          "2026-03-01T08:00:00.000Z"]);
      await ctx.deps.db.query(
        `UPDATE finance_grants SET status = 'active', decided_by = $2,
           decided_at = $3, step_up_checked = true WHERE id = $1`,
        [id, randomUUID(), "2026-03-01T08:00:00.000Z"]);
    }
  };
  const decide = (u: SeedUser, approvalId: string) =>
    as(u, "POST", `/v1/approvals/${approvalId}/approve`, { stepOrder: 1 });

  beforeAll(async () => {
    ctx = await makeApp();
    s = await seedCompany(ctx, "ledger");
    owner2 = await addOwner(ctx, s);
    await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: s.owner.userId }, (tx) => applyFinanceSettings(tx,
      { companyId: s.companyId, userId: s.owner.userId,
        at: "2026-03-01T08:00:00.000Z", newId: () => randomUUID() },
      SETTINGS));
    const [e] = await ctx.deps.db.query<{ id: string }>(
      "SELECT id FROM ledger_entities WHERE company_id = $1",
      [s.companyId]);
    entity = e!.id;
    await give(s.hr, "prepare", "post");
    await give(s.manager, "approve");
    await give(s.owner, "close-period");
    await give(owner2, "close-period");
  });

  it("a member with no finance grant reads and writes nothing",
    async () => {
      for (const u of [s.employee, s.manager]) {
        if (u === s.manager) continue;
        for (const path of ["/v1/ledger/journals", "/v1/ledger/periods",
          "/v1/ledger/integrity", "/v1/ledger/posting/exceptions",
          "/v1/ledger/rules"]) {
          const r = await as(u, "GET", q(path));
          expect(r.status, path).toBe(403);
          expect(r.body.error.code, path).toBe("GRANT_REQUIRED");
        }
        const w = await as(u, "POST", q("/v1/ledger/posting/run"));
        expect(w.body.error.code).toBe("GRANT_REQUIRED");
      }
      const other = await as(s.hr, "GET",
        `/v1/ledger/journals?entityId=${randomUUID()}`);
      expect(other.status).toBe(404);
    });

  it("a manual journal: prepare, another approves, a poster books",
    async () => {
      const body = { content: { kind: "entry", entityId: entity,
        series: "GJ", entryDate: "2026-03-10", sourceType: "manual-adj",
        sourceId: "adj-1", memo: "Software subscription",
        lines: [{ accountCode: "6120", debit: "100.00", credit: "0.00" },
          { accountCode: "2010", debit: "0.00", credit: "100.00" }] } };
      const d = await as(s.hr, "POST", "/v1/ledger/journal-drafts", body);
      expect(d.status, d.text).toBe(201);
      expect(d.body).toMatchObject({ status: "prepared" });
      const own = await decide(s.hr, d.body.approvalId);
      expect(own.status).toBe(403);
      expect((await as(s.hr, "POST",
        `/v1/ledger/journal-drafts/${d.body.id}/post`)).body.error.code)
        .toBe("DRAFT_NOT_SIGNED_OFF");
      const inbox = await as(s.manager, "GET", "/v1/approvals/inbox");
      expect(inbox.body.items.map((t: { subjectType: string }) =>
        t.subjectType)).toEqual(["journal"]);
      const ok = await decide(s.manager, d.body.approvalId);
      expect(ok.status, ok.text).toBe(200);
      expect((await as(s.employee, "POST",
        `/v1/ledger/journal-drafts/${d.body.id}/post`)).body.error.code)
        .toBe("GRANT_REQUIRED");
      const posted = await as(s.hr, "POST",
        `/v1/ledger/journal-drafts/${d.body.id}/post`);
      expect(posted.status, posted.text).toBe(200);
      const list = await as(s.hr, "GET", q("/v1/ledger/journals"));
      expect(list.body.items).toMatchObject([{ origin: "manual",
        masked: false, totalDebit: "100.00" }]);
    });

  it("a journal with pay on one line hides every amount", async () => {
    const d = await as(s.hr, "POST", "/v1/ledger/journal-drafts", {
      content: { kind: "entry", entityId: entity, series: "GJ",
        entryDate: "2026-03-11", sourceType: "manual-adj",
        sourceId: "adj-pay",
        lines: [{ accountCode: "5010", debit: "321.00", credit: "0.00" },
          { accountCode: "2010", debit: "0.00", credit: "321.00" }] } });
    expect((await decide(s.manager, d.body.approvalId)).status).toBe(200);
    expect((await as(s.hr, "POST",
      `/v1/ledger/journal-drafts/${d.body.id}/post`)).status).toBe(200);
    const list = await as(s.hr, "GET", q("/v1/ledger/journals"));
    const j = list.body.items.find((x: { totalDebit: string | null }) =>
      x.totalDebit === null);
    expect(j.masked).toBe(true);
    expect(j.lines.every((l: { debit: string | null }) => l.debit === null))
      .toBe(true);
    expect(list.text).not.toContain("321.00");
  });

  it("the approver summary hides the total of a manual draft that "
    + "touches pay, and shows a plain one", async () => {
    const entry = (sourceId: string, debit: string) => ({ content: {
      kind: "entry", entityId: entity, series: "GJ",
      entryDate: "2026-03-12", sourceType: "manual-adj", sourceId,
      lines: [{ accountCode: debit, debit: "456.00", credit: "0.00" },
        { accountCode: "2010", debit: "0.00", credit: "456.00" }] } });
    const pay = await as(s.hr, "POST", "/v1/ledger/journal-drafts",
      entry("sum-pay", "5010"));
    const plain = await as(s.hr, "POST", "/v1/ledger/journal-drafts",
      entry("sum-plain", "6120"));
    const inbox = await as(s.manager, "GET", "/v1/approvals/inbox");
    const task = (id: string) => inbox.body.items.find(
      (t: { approvalId: string }) => t.approvalId === id);
    expect(task(pay.body.approvalId).summary.total).toBeNull();
    expect(task(plain.body.approvalId).summary.total).not.toBeNull();
    expect(JSON.stringify(task(pay.body.approvalId))).not.toContain("456");
    await decide(s.manager, pay.body.approvalId);
    await decide(s.manager, plain.body.approvalId);
  });

  it("a close needs a second holder, and the move runs on approval",
    async () => {
      const r = await as(s.owner, "POST", "/v1/ledger/period-close-requests",
        { entityId: entity, period: "2026-02", target: "soft-closed" });
      expect(r.status, r.text).toBe(201);
      expect((await decide(s.owner, r.body.approvalId)).status).toBe(403);
      expect((await as(s.owner, "GET", q("/v1/ledger/periods"))).body.items)
        .toEqual([]);
      const ok = await decide(owner2, r.body.approvalId);
      expect(ok.status, ok.text).toBe(200);
      expect((await as(s.owner, "GET", q("/v1/ledger/periods"))).body.items)
        .toEqual([{ period: "2026-02", status: "soft-closed" }]);
    });

  it("the pay stream: approved run, one journal, pay masked by grant",
    async () => {
      expect((await as(s.owner, "POST", q("/v1/ledger/posting-worker"),
        {})).status).toBe(201);
      const run = await postRun(ctx, s.hr, s, "led-1", march);
      expect(run.status, run.text).toBe(201);
      const ok = await as(owner2, "POST",
        `/v1/pay-runs/${run.body.id}/approve`);
      expect(ok.status, ok.text).toBe(200);
      const first = await as(s.owner, "POST", q("/v1/ledger/posting/run"));
      expect(first.body, first.text).toMatchObject({ posted: 1,
        exceptions: [] });
      const again = await as(s.owner, "POST", q("/v1/ledger/posting/run"));
      expect(again.body).toMatchObject({ posted: 0 });
      const rows = await ctx.deps.db.query<{ total_debit: bigint;
        created_by: string }>(
        "SELECT total_debit, created_by FROM journals WHERE origin = " +
        "'system'");
      expect(rows).toHaveLength(1);
      expect(rows[0]!.created_by).not.toBe(s.owner.userId);
      const hidden = await as(s.hr, "GET", q("/v1/ledger/journals"));
      const pay = hidden.body.items.find((j: { origin: string }) =>
        j.origin === "system");
      expect(pay).toMatchObject({ masked: true, totalDebit: null });
      expect(JSON.stringify(pay.lines)).not.toMatch(/\d+\.\d\d/);
      await give(s.hr, "view-pay-cost");
      const shown = await as(s.hr, "GET", q("/v1/ledger/journals"));
      const same = shown.body.items.find((j: { origin: string }) =>
        j.origin === "system");
      expect(same.masked).toBe(false);
      expect(BigInt(same.totalDebit.replace(".", ""))).toBe(
        rows[0]!.total_debit);
      expect((await as(s.employee, "GET", q("/v1/ledger/journals")))
        .status).toBe(403);
      // A reversal of the pay journal shows the approver no total.
      const rev = await as(s.hr, "POST", "/v1/ledger/journal-drafts", {
        content: { kind: "reversal", entityId: entity,
          journalId: same.id } });
      expect(rev.status, rev.text).toBe(201);
      const inbox = await as(s.manager, "GET", "/v1/approvals/inbox");
      const task = inbox.body.items.find((t: { approvalId: string }) =>
        t.approvalId === rev.body.approvalId);
      expect(task.summary.total).toBeNull();
    });

  it("anchors once a day and the integrity route reads it back",
    async () => {
      const a = await as(s.owner, "POST", q("/v1/ledger/anchor"));
      expect(a.body).toMatchObject({ anchored: true });
      expect((await as(s.owner, "POST", q("/v1/ledger/anchor"))).body)
        .toMatchObject({ anchored: false });
      const i = await as(s.owner, "GET", q("/v1/ledger/integrity"));
      expect(i.body, i.text).toMatchObject({ ok: true });
      // The test clock is far from the database's: drift is reported.
      expect(i.body.clockDriftCount).toBeGreaterThan(0);
      expect((await as(s.hr, "GET", q("/v1/ledger/integrity"))).status)
        .toBe(403);
    });

  it("a ledger integrity check leaves an audit line, with counts only",
    async () => {
      const lines = () => ctx.deps.db.query<{ actor_user_id: string;
        data: unknown }>(
        `SELECT actor_user_id, data FROM audit_events
         WHERE company_id = $1 AND action = 'ledger.integrity-checked'
         ORDER BY seq`, [s.companyId]);
      const before = (await lines()).length;
      const i = await as(s.owner, "GET", q("/v1/ledger/integrity"));
      expect(i.status, i.text).toBe(200);
      const after = await lines();
      expect(after).toHaveLength(before + 1);
      const last = after[after.length - 1]!;
      expect(last.actor_user_id).toBe(s.owner.userId);
      expect(JSON.stringify(last.data)).toMatch(/"integrityOk":\s*true/);
      // A refused reader writes nothing.
      expect((await as(s.hr, "GET", q("/v1/ledger/integrity"))).status)
        .toBe(403);
      expect(await lines()).toHaveLength(before + 1);
    });

  it("the journal subject keeps its step-up on the post, not the "
    + "decision", async () => {
    const { registrationFor } = await import("@payroll/contract");
    expect(registrationFor("journal").mfaToDecide).toBe(false);
    expect(registrationFor("period-close").mfaToDecide).toBe(true);
    const { ROUTES } = await import("@payroll/contract");
    expect(ROUTES.find((r) => r.id === "postJournalDraft")!.mfa).toBe(true);
  });
  it("every step-up route refuses a session without MFA", async () => {
    const plain = async (u: SeedUser) => ({ ...u, token: (await login(
      ctx.app, u.email, PASSWORD)).body.token as string });
    const hr = await plain(s.hr);
    const owner = await plain(s.owner);
    const id = randomUUID();
    const refused = [
      await as(hr, "POST", `/v1/ledger/journal-drafts/${id}/post`),
      await as(owner, "POST", q("/v1/ledger/posting-worker"), {}),
      await as(hr, "POST", `/v1/ledger/rules/pay-run/2/sign-off?entityId=`
        + entity),
      await as(hr, "POST", "/v1/ledger/posting/repost", { entityId: entity,
        sourceType: "pay-run", sourceId: "x" })];
    for (const r of refused) {
      expect(r.status, r.text).toBe(403);
      expect(r.body.error.code).toBe("MFA_REQUIRED");
    }
    const c = await as(s.owner, "POST", "/v1/ledger/period-close-requests",
      { entityId: entity, period: "2026-04", target: "soft-closed" });
    const o2 = await plain(owner2);
    const noMfa = await decide(o2, c.body.approvalId);
    expect(noMfa.body.error.code).toBe("MFA_REQUIRED");
    expect((await decide(owner2, c.body.approvalId)).status).toBe(200);
  });
});
