import { quoteTotals } from "@payroll/engine/crm";
import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { loadWho } from "../src/crm/access";
import { dubaiDay, type Cx } from "../src/crm/cx";
import { convertQuote } from "../src/crm/quotes";
import type { SalesPort } from "../src/crm/ports";
import { loadTemplate } from "../src/crm/settings";
import { code, crmWorld, useTemplate, type CrmWorld } from
  "./helpers/crm-world";
import { keepSessions } from "./helpers/seed-time";

let w: CrmWorld;
let oppId: string;

beforeAll(async () => {
  w = await crmWorld("crmq");
  await useTemplate(w, "bank-products");
  const l = await w.by(w.rep, "POST", "/v1/crm/leads", { name: "Rashid",
    source: "branch", offerType: "loan" });
  const c = await w.by(w.rep, "POST", `/v1/crm/leads/${l.body.id}/convert`,
    { opportunity: { value: 9_000_000, closeBy: "2026-07-01" } });
  oppId = c.body.opportunity.id;
});

/** Lines worth `net` fils before VAT (one line, quantity 1). */
const lines = (net: number) => [{ offerType: "loan",
  description: "Arrangement", qtyMilli: 1000, unit: net, discountBp: 0 }];

const mk = async (net: number, who = w.rep) => {
  const r = await w.by(who, "POST", "/v1/crm/quotes", { oppId,
    lines: lines(net) });
  expect(r.status, r.text).toBe(201);
  return r.body;
};
const q = (id: string, action: string, who = w.rep, body: unknown = {}) =>
  w.by(who, "POST", `/v1/crm/quotes/${id}/${action}`, body);

describe("quote totals are the server's", () => {
  it("match the engine, and a tampered client total is ignored",
    async () => {
      const body = { oppId, note: "n", total: 1, vat: 1, subtotal: 1,
        state: "sent", needs: null, totals: { total: 1 },
        lines: [{ offerType: "loan", description: "A", qtyMilli: 1500,
          unit: 333_333, discountBp: 1250, total: 1, net: 1, id: "x" },
        { offerType: "loan", description: "B", qtyMilli: 3000,
          unit: 12_345, discountBp: 0 }] };
      const r = await w.by(w.rep, "POST", "/v1/crm/quotes", body);
      expect(r.status, r.text).toBe(201);
      const want = quoteTotals(r.body.current.lines, 5);
      expect(r.body.totals).toEqual(want);
      expect(r.body.totals.total).not.toBe(1);
      expect(r.body.state).toBe("draft");
      expect(r.body.ref).toMatch(/^Q-\d{4}$/);
      expect(r.body.current.lines[0].id).not.toBe("x");
      // 1.5 x 333,333 = 499,999.5 -> 500,000 (round half up).
      expect(want.lines[0]!.gross).toBe(500_000);
      expect(want.lines[0]!.discount).toBe(62_500);
      // A stored quote reads back the same figures.
      const g = await w.by(w.rep, "GET", `/v1/crm/quotes/${r.body.id}`);
      expect(g.body.totals).toEqual(want);
    });

  it("a revision keeps the history and goes back to draft", async () => {
    const a = await mk(1_000_000);
    const r = await q(a.id, "revise", w.rep, { lines: lines(2_000_000),
      note: "bigger" });
    expect(r.status, r.text).toBe(200);
    expect(r.body.current.n).toBe(2);
    expect(r.body.history).toHaveLength(1);
    expect(r.body.history[0].n).toBe(1);
    expect(r.body.totals.net).toBe(2_000_000);
  });

  it("numbers run Q-0001, Q-0002 within the company", async () => {
    const x = await mk(100_000);
    const y = await mk(100_000);
    const n = (r: { ref: string }) => Number(r.ref.slice(2));
    expect(n(y)).toBe(n(x) + 1);
  });
});

describe("sign-off route by amount", () => {
  it("a small quote needs no second person", async () => {
    const a = await mk(100_000);
    expect(a.needs).toBeNull();
    const s = await q(a.id, "submit");
    expect(s.body.state).toBe("signed-off");
  });

  it("a manager-tier quote waits; the maker cannot sign it", async () => {
    const a = await mk(10_000_000);
    expect(a.needs).toBe("sales_manager");
    const s = await q(a.id, "submit");
    expect(s.body).toMatchObject({ state: "waiting", needs:
      "sales_manager" });
    const own = await q(a.id, "sign-off");
    expect(code(own)).toBe("CRM_SIGN_OWN");
    const rep2 = await q(a.id, "sign-off", w.rep2);
    expect(code(rep2)).toBe("CRM_SIGN_ROLE");
    const ok = await q(a.id, "sign-off", w.s.hr);
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body).toMatchObject({ state: "signed-off",
      decidedBy: w.s.hr.userId, decidedOn: "2026-03-01" });
    const again = await q(a.id, "sign-off", w.s.hr);
    expect(code(again)).toBe("CRM_QUOTE_STATE");
  });

  it("a manager cannot sign off their own quotation either", async () => {
    const a = await mk(10_000_000, w.s.hr);
    await q(a.id, "submit", w.s.hr);
    const own = await q(a.id, "sign-off", w.s.hr);
    expect(code(own)).toBe("CRM_SIGN_OWN");
  });

  it("a top-tier quote needs the general manager (the owner)",
    async () => {
      const a = await mk(60_000_000);
      expect(a.needs).toBe("gm");
      await q(a.id, "submit");
      const hr = await q(a.id, "sign-off", w.s.hr);
      expect(code(hr)).toBe("CRM_SIGN_ROLE");
      const gm = await q(a.id, "sign-off", w.s.owner);
      expect(gm.status, gm.text).toBe(200);
    });

  it("decline records the reason and the quote can be revised",
    async () => {
      const a = await mk(10_000_000);
      await q(a.id, "submit");
      const bare = await q(a.id, "decline", w.s.hr, {});
      expect(bare.status).toBe(400);
      const d = await q(a.id, "decline", w.s.hr,
        { reason: "Margin too thin" });
      expect(d.body).toMatchObject({ state: "declined",
        decideReason: "Margin too thin" });
      const rev = await q(a.id, "revise", w.rep, {
        lines: lines(8_000_000) });
      expect(rev.body.state).toBe("draft");
      expect(rev.body.decideReason).toBe("");
    });

  it("a rep cannot touch another rep's quotation", async () => {
    const a = await mk(100_000);
    const r = await q(a.id, "submit", w.rep2);
    expect(code(r)).toBe("CRM_NOT_OWNER");
  });
});

describe("send, answer, nudge", () => {
  it("sends only a signed off quote, then takes the answer", async () => {
    const a = await mk(100_000);
    expect(code(await q(a.id, "send"))).toBe("CRM_QUOTE_STATE");
    await q(a.id, "submit");
    const s = await q(a.id, "send");
    expect(s.body).toMatchObject({ state: "sent", sentOn: "2026-03-01" });
    const ans = await q(a.id, "answer", w.rep, { outcome: "accepted" });
    expect(ans.body).toMatchObject({ state: "accepted",
      answeredOn: "2026-03-01" });
  });

  it("the engine decides the nudge; a due one logs a task", async () => {
    const a = await mk(100_000);
    await q(a.id, "submit");
    await q(a.id, "send");
    const early = await q(a.id, "nudge");
    expect(early.body).toMatchObject({ nudged: false, why: "waiting",
      n: 0, nextOn: "2026-03-04", channel: "demo-channel" });
    w.ctx.clock.advance(3 * 86_400_000);
    await keepSessions(w.ctx);
    const due = await q(a.id, "nudge");
    expect(due.body).toMatchObject({ nudged: true, n: 1, why: "due",
      nextOn: "2026-03-07" });
    expect(due.body.quote.nudges).toEqual(["2026-03-04"]);
    const twice = await q(a.id, "nudge");
    expect(twice.body.nudged).toBe(false);
    const tasks = await w.by(w.rep, "GET", "/v1/crm/activities" +
      `?recordKind=quote&recordId=${a.id}`);
    expect(tasks.body.items).toHaveLength(1);
    expect(tasks.body.items[0]).toMatchObject({ origin: "nudge",
      kind: "task", owner: w.rep.userId, due: "2026-03-04" });
    const ev = await w.by(w.rep, "GET", "/v1/crm/events" +
      `?recordKind=quote&recordId=${a.id}`);
    expect(ev.body.items.map((e: { text: string }) => e.text)
      .some((t: string) => t.includes("Demo channel"))).toBe(true);
    // Once answered, no more nudges.
    await q(a.id, "answer", w.rep, { outcome: "rejected" });
    const done = await q(a.id, "nudge");
    expect(done.body).toMatchObject({ nudged: false, why: "not-sent" });
    w.ctx.clock.advance(-3 * 86_400_000);
    await keepSessions(w.ctx);
  });
});

describe("convert through the sales port", () => {
  async function accepted() {
    const a = await mk(2_000_000);
    await q(a.id, "submit");
    await q(a.id, "send");
    await q(a.id, "answer", w.rep, { outcome: "accepted" });
    return a;
  }

  it("with the sales module OFF the fallback keeps customer and draft",
    async () => {
      const a = await accepted();
      const r = await q(a.id, "convert", w.rep, {});
      expect(r.status, r.text).toBe(201);
      expect(r.body.via).toBe("crm-fallback");
      expect(r.body.quote.state).toBe("converted");
      expect(r.body.customerId).toMatch(/^crm-/);
      const rows = await w.ctx.deps.db.query<{ total: bigint;
        customer_id: string }>(
        `SELECT total, customer_id FROM crm_invoice_drafts
         WHERE id = $1`, [r.body.invoiceDraftId]);
      expect(Number(rows[0]!.total)).toBe(r.body.quote.totals.total);
      expect(rows[0]!.customer_id).toBe(r.body.customerId);
      const co = await w.by(w.rep, "GET", "/v1/crm/companies");
      expect(co.body.items.some((x: { customerId: string | null }) =>
        x.customerId === r.body.customerId)).toBe(true);
      const again = await q(a.id, "convert", w.rep, {});
      expect(code(again)).toBe("CRM_QUOTE_STATE");
    });

  it("only an accepted quote converts", async () => {
    const a = await mk(100_000);
    expect(code(await q(a.id, "convert"))).toBe("CRM_QUOTE_STATE");
  });

  it("with the sales module ON a fake port gets the customer and draft",
    async () => {
      const a = await accepted();
      const calls: string[] = [];
      const fake: SalesPort = { name: "sales",
        async createCustomer(_tx, i) {
          calls.push(`customer:${i.name}`);
          return { customerId: "cust-42" };
        },
        async createInvoiceDraft(_tx, i) {
          calls.push(`draft:${i.customerId}:${i.total}`);
          return { draftId: "inv-draft-7" };
        } };
      const out = await withTenant(w.ctx.deps.db, { companyId:
        w.s.companyId, userId: w.rep.userId }, async (tx) => {
        const at = w.ctx.clock.now.toISOString();
        const c: Cx = { tx, companyId: w.s.companyId,
          userId: w.rep.userId, at, today: dubaiDay(at),
          newId: w.ctx.deps.newId, tpl: await loadTemplate(tx,
            w.s.companyId),
          who: await loadWho(tx, w.s.companyId, w.rep.userId, at) };
        return convertQuote(c, fake, a.id, "Rashid Trading");
      });
      expect(out).toMatchObject({ via: "sales", customerId: "cust-42",
        invoiceDraftId: "inv-draft-7" });
      expect(calls).toEqual(["customer:Rashid Trading",
        `draft:cust-42:${a.totals.total}`]);
      expect(out.quote.state).toBe("converted");
      // Nothing was kept in the CRM fallback table.
      const kept = await w.ctx.deps.db.query(
        "SELECT 1 FROM crm_invoice_drafts WHERE quote_id = $1", [a.id]);
      expect(kept).toEqual([]);
    });
});
