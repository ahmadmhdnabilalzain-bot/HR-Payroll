// @vitest-environment node
import { describe, expect, it } from "vitest";
import { checkBalanced } from "@payroll/engine";
import { waitingCount } from "../../src/demo/approvals";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { inboxNotes, inboxTasks } from "../../src/home/inbox/model";
import { accountLines, buildLedger, trialOf } from "../../src/ledger/derive";
import { accountsFor, type Mode } from "../../src/ledger/accounts";
import { ALL_AREAS } from "../../src/nav/areas";
import { salesOpening, salesPostings } from "../../src/sales/postings";
import type { SalesAction } from "../../src/sales/state";
import { totalsOf } from "../../src/sales/vat";
import { waitingFor } from "../../src/sales/work";
import { invoiceOf, world } from "../../src/sales/world";

const d = buildDemoData();
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const DAY = d.payCalendar().asOf;
const as = (role: Role, s: DemoState = INITIAL): DemoState =>
  ({ ...s, role });
const LEAK = /AED|\d,\d{3}|\bAE\d{2}[\s\d*]*\d{4}\b|\d{15}/;

interface Walk { s: DemoState; trail: string[] }
/** One action as the app does it: the state, then its audit line. */
function go(w: Walk, role: Role, a: SalesAction): Walk {
  const before = as(role, w.s);
  const next = reduce(before, a as Action);
  const entry = next === before ? null : auditFor(a as Action, before, d);
  const s = entry === null ? next : reduce(next, { type: "audit-append",
    entry });
  return { s, trail: entry === null ? w.trail : [...w.trail,
    entry.action] };
}

const src = (s: DemoState, mode: Mode) => ({ today: DAY, mode,
  run: "2026-10", runSigned: false, payLines: null,
  headcounts: new Map<string, number>(), settlements: [], claims: [],
  recon: { loaded: false, signed: false, file: null }, log: s.ledgerLog,
  books: salesPostings(s, mode), opening: salesOpening(s.sales, mode) });


const inv = (customerId = "cust-s1", price = 100_000): SalesAction =>
  ({ type: "sal-inv-save", by: hr, on: DAY, doc: { id: "", customerId,
    date: DAY, lines: [{ description: "Work", qty: 2, unitPrice: price,
      taxCode: "SR" }] } });
const rcpt = (invoiceId: string, amount: number): SalesAction =>
  ({ type: "sal-rcpt-add", date: DAY, method: "transfer",
    reference: "PAY-7001", allocs: [{ invoiceId, amount }], by: hr,
    on: DAY });

let w: Walk = { s: INITIAL, trail: [] };

describe("the untouched story does not move", () => {
  it("keeps the headline figures and HR's waiting count", () => {
    const h = d.headline();
    expect(waitingCount(d, as("hr"))).toBe(4);
    expect(String(h.netTotalFils)).toBe("93373094");
    expect(String(h.grossTotalFils)).toBe("93868094");
    expect(String(h.sifTotalFils)).toBe("90843094");
    expect(String(h.heldNetFils)).toBe("2530000");
  });

  it("posts nothing, and adds no row, task or count", () => {
    for (const mode of ["B", "S"] as const) {
      expect(salesPostings(INITIAL, mode)).toEqual([]);
    }
    for (const role of ["hr", "gm", "it", "manager", "employee"] as const) {
      const n = inboxNotes(d, as(role)).filter((x) => /^sal-/.test(x.id));
      const t = inboxTasks(d, as(role)).filter((x) => /^sal-/.test(x.id));
      expect([n, t]).toEqual([[], []]);
      for (const a of ALL_AREAS.filter((y) => y.id.startsWith("sales."))) {
        expect(a.count?.({ data: d, state: as(role) }) ?? null).toBeNull();
      }
    }
    expect(() => JSON.stringify(INITIAL.sales)).not.toThrow();
  });

  it("the books hold no sales until someone issues one", () => {
    const l = buildLedger(src(INITIAL, "B"));
    expect(l.journals.filter((j) => j.source === "sales")).toEqual([]);
  });
});

describe("a sales walk reaches the ledger", () => {
  it("draft, send, sign off, receipt, a second invoice and its void", () => {
    w = go(w, "hr", inv());
    w = go(w, "hr", { type: "sal-inv-submit", id: "inv-1", by: hr,
      dupReason: "" });
    expect(waitingFor(w.s, gm).map((i) => i.id)).toEqual(["inv-1"]);
    w = go(w, "gm", { type: "sal-inv-decide", id: "inv-1", verdict:
      "sign-off", by: gm, on: DAY, reason: "" });
    w = go(w, "hr", rcpt("inv-1", 50_000));
    w = go(w, "hr", inv("cust-s2", 7_777));
    w = go(w, "hr", { type: "sal-inv-submit", id: "inv-2", by: hr,
      dupReason: "" });
    w = go(w, "gm", { type: "sal-inv-decide", id: "inv-2", verdict:
      "sign-off", by: gm, on: DAY, reason: "" });
    w = go(w, "hr", { type: "sal-inv-void", id: "inv-2", reason:
      "Wrong customer", date: DAY, by: hr, on: DAY });
    // The credit note posts only when a second person signs it off.
    w = go(w, "gm", { type: "sal-cn-decide", id: "inv-2", verdict:
      "sign-off", reason: "", by: gm, on: DAY });
    expect(w.trail).toEqual(["sales.invoice-drafted", "sales.invoice-sent",
      "sales.invoice-issued", "sales.receipt-recorded",
      "sales.invoice-drafted", "sales.invoice-sent",
      "sales.invoice-issued", "sales.credit-note-raised",
      "sales.credit-note-signed-off"]);
  });

  it("one balanced journal per invoice, credit note and receipt", () => {
    const posts = salesPostings(w.s, "B");
    expect(posts.map((x) => x.id)).toEqual(["auto:sales:inv:inv-1",
      "auto:sales:inv:inv-2", "auto:sales:cn:inv-2",
      "auto:sales:rcpt:rcpt-1"]);
    const t = totalsOf(w.s.sales.invoices[0]!.lines, DAY);
    expect(posts[0]!.lines.map((l) => [l.account, Number(l.debit +
      l.credit)])).toEqual([["1310", t.total], ["4010", t.net],
      ["2310", t.vat]]);
    for (const x of posts) {
      expect(() => checkBalanced(x.lines.map((l, i) => ({ account:
        l.account, debit: l.debit as never, credit: l.credit as never,
        no: i })) as never)).not.toThrow();
    }
  });

  it("posts once however often rebuilt; the trial balance balances; " +
    "1310 equals what the report says is owed, the seeded rows in the "
    + "demo opening", () => {
    for (const mode of ["B", "S"] as const) {
      const a = buildLedger(src(w.s, mode));
      const b = buildLedger(src(w.s, mode));
      const mine = a.journals.filter((j) => j.source === "sales");
      expect(mine).toHaveLength(4);
      expect(new Set(mine.map((j) => j.id)).size).toBe(4);
      expect(mine.map((j) => j.id)).toEqual(b.journals.filter((j) =>
        j.source === "sales").map((j) => j.id));
      expect(trialOf(a.journals, mode, true).balanced).toBe(true);
      expect(a.exceptions).toEqual([]);
      const open = new Set(accountsFor(mode).map((x) => x.code));
      for (const j of mine) {
        for (const l of j.lines) expect(open.has(l.account)).toBe(true);
      }
    }
    const l = buildLedger(src(w.s, "B"));
    const books = accountLines(l.journals, "1310").at(-1)?.running ?? 0n;
    const owed = world(w.s.sales).invoices.reduce((a, i) => a + i.owed, 0);
    expect(books).toBe(BigInt(owed));
    // Of which the seeded open invoices: the aged receivables at the start.
    const seeded = world(w.s.sales).invoices.filter((i) =>
      i.id.startsWith("inv-s")).reduce((a, i) => a + i.owed, 0);
    expect(seeded).toBe(3_237_500);
  });

  it("a receipt on a seeded open invoice books that invoice first", () => {
    const v = go({ s: INITIAL, trail: [] }, "hr", rcpt("inv-s2", 10_000));
    const ids = salesPostings(v.s, "B").map((x) => x.id);
    expect(ids).toEqual(["auto:sales:inv:inv-s2", "auto:sales:rcpt:rcpt-1"]);
    const l = buildLedger(src(v.s, "B"));
    expect(trialOf(l.journals, "B", true).balanced).toBe(true);
    expect(invoiceOf(world(v.s.sales), "inv-s2")!.shown).toBe("part-paid");
  });

  it("a reversed receipt keeps its journal and adds a reversing one; a "
    + "signed-off credit note is not taken back by a void undo", () => {
      let v = go(w, "hr", { type: "sal-rcpt-undo", id: "rcpt-1", by: hr,
        date: DAY, on: DAY });
      v = go(v, "hr", { type: "sal-void-undo", id: "inv-2", by: hr });
      expect(salesPostings(v.s, "B").map((x) => x.id)).toEqual([
        "auto:sales:inv:inv-1", "auto:sales:inv:inv-2",
        "auto:sales:cn:inv-2", "auto:sales:rcpt:rcpt-1",
        "auto:sales:rcptrev:rcpt-1"]);
      const l = buildLedger(src(v.s, "B"));
      expect(trialOf(l.journals, "B", true).balanced).toBe(true);
    });
});

describe("the period lock is honoured", () => {
  it("an invoice dated in a closed month cannot be sent", () => {
    let v = go({ s: INITIAL, trail: [] }, "hr", { ...inv() as
      Extract<SalesAction, { type: "sal-inv-save" }>, doc: { id: "",
      customerId: "cust-s1", date: "2026-09-15", lines: [{ description:
        "Work", qty: 1, unitPrice: 100, taxCode: "SR" }] } });
    const before = v;
    v = go(v, "hr", { type: "sal-inv-submit", id: "inv-1", by: hr,
      dupReason: "" });
    expect(v.s.sales).toBe(before.s.sales);
    expect(v.trail).toEqual(before.trail);
  });
});

describe("audit, notes and tasks", () => {
  it("every action wrote one audit line, with no amount or TRN", () => {
    expect(w.s.auditAdded.filter((a) => a.action.startsWith("sales.")))
      .toHaveLength(9);
    for (const a of w.s.auditAdded) expect(a.summary).not.toMatch(LEAK);
  });

  it("a refused step writes no audit line", () => {
    const again = go(w, "hr", rcpt("inv-1", 99_999_999));
    expect(again.s.sales).toBe(w.s.sales);
    expect(again.trail).toEqual(w.trail);
  });

  it("a waiting credit note tells the other signer, not the raiser or IT",
    () => {
      let v: Walk = go({ s: INITIAL, trail: [] }, "hr", inv());
      v = go(v, "hr", { type: "sal-inv-submit", id: "inv-1", by: hr,
        dupReason: "" });
      v = go(v, "gm", { type: "sal-inv-decide", id: "inv-1", verdict:
        "sign-off", by: gm, on: DAY, reason: "" });
      v = go(v, "hr", { type: "sal-inv-void", id: "inv-1", reason:
        "Wrong customer", date: DAY, by: hr, on: DAY });
      const t = inboxTasks(d, as("gm", v.s)).filter((x) =>
        /^sal-cn-task/.test(x.id));
      const n = inboxNotes(d, as("gm", v.s)).filter((x) =>
        /^sal-cn-ask/.test(x.id));
      expect(t).toHaveLength(1);
      expect(n).toHaveLength(1);
      expect(`${t[0]!.title} ${n[0]!.body}`).not.toMatch(LEAK);
      expect(inboxTasks(d, as("hr", v.s)).filter((x) =>
        /^sal-cn-task/.test(x.id))).toEqual([]);
      for (const role of ["it", "manager", "employee"] as const) {
        expect(inboxNotes(d, as(role, v.s)).filter((x) =>
          /^sal-/.test(x.id))).toEqual([]);
      }
    });

  it("a waiting invoice tells the other signer, not the preparer or IT",
    () => {
      let v: Walk = go({ s: INITIAL, trail: [] }, "hr", inv());
      v = go(v, "hr", { type: "sal-inv-submit", id: "inv-1", by: hr,
        dupReason: "" });
      const t = inboxTasks(d, as("gm", v.s)).filter((x) =>
        /^sal-inv-task/.test(x.id));
      const n = inboxNotes(d, as("gm", v.s)).filter((x) =>
        /^sal-inv-ask/.test(x.id));
      expect(t).toHaveLength(1);
      expect(n).toHaveLength(1);
      expect(`${t[0]!.title} ${n[0]!.body}`).not.toMatch(LEAK);
      expect(inboxTasks(d, as("hr", v.s)).filter((x) =>
        /^sal-inv-task/.test(x.id))).toEqual([]);
      for (const role of ["it", "manager", "employee"] as const) {
        expect(inboxNotes(d, as(role, v.s)).filter((x) =>
          /^sal-/.test(x.id))).toEqual([]);
      }
      expect(waitingCount(d, as("hr", v.s))).toBe(4);
    });
});
