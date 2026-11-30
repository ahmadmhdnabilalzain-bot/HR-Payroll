// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { checkBalanced } from "@payroll/engine";
import { buildDemoData } from "../../src/demo/data/adapter";
import { reduce, INITIAL, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { booksPostings } from "../../src/ledger/books";
import { buildLedger, trialOf } from "../../src/ledger/derive";
import { totalsOf } from "../../src/sales/vat";
import { postingsOf } from "../../src/subscriptions/postings";
import { dueRecs } from "../../src/subscriptions/state";
import type { SubsAction } from "../../src/subscriptions/state";
import { setSalesPort } from "../../src/subscriptions/ports";
import { dueReminders } from "../../src/subscriptions/work";
import { adapter } from "../../src/wiring/subscriptions-sales.adapter";

import { SUBS_INITIAL } from "../../src/subscriptions/seed";

const NEW_ID = `sub-${SUBS_INITIAL.contracts.length + 1}`;
const d = buildDemoData();
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const DAY = d.payCalendar().asOf;
const base = { by: hr, on: DAY };
const start = (role: Role = "hr"): DemoState => ({ ...INITIAL, role,
  signedIn: true, seatGrants: [], readOnly: false });
const go = (s: DemoState, a: unknown, role: Role = "hr"): DemoState =>
  reduce({ ...s, role }, a as Action);

beforeEach(() => adapter.install());
afterEach(() => adapter.install());

const add = (s: DemoState, planId = "tpl-gym-gold-m",
  from = "2026-10-01", name = "Harbour Trading LLC", term = 12) =>
  go(s, { type: "subs-contract-add", ...base, f: { party: { id: null,
    name }, planId, start: from, termMonths: term, note: "" } });
const lastBill = (s: DemoState) => s.subs.bills.at(-1)!;

/** Add, bill, and have Sales sign the draft off (a second person). */
function issued(planId = "tpl-gym-gold-a", name = "Harbour Trading LLC")
  : DemoState {
  let s = add(start(), planId, "2026-10-01", name);
  s = go(s, { type: "subs-bill-run", through: DAY, ...base });
  const id = lastBill(s).invoiceId!;
  s = go(s, { type: "sal-inv-submit", id, by: hr, dupReason: "" });
  return go(s, { type: "sal-inv-decide", id, verdict: "sign-off", by: gm,
    on: DAY, reason: "" }, "gm");
}
const mine = (s: DemoState) => postingsOf(s, s.subs);
const sum = (s: DemoState, acc: string) => mine(s).flatMap((p) => p.lines)
  .filter((l) => l.account === acc)
  .reduce((a, l) => a + l.debit - l.credit, 0n);

describe("the default story does not move", () => {
  it("no subscription journal, trial balance balances, figures hold", () => {
    expect(booksPostings(INITIAL, "B").some((p) =>
      p.id.startsWith("auto:subs"))).toBe(false);
    for (const mode of ["B", "S"] as const) {
      const l = buildLedger({ today: DAY, mode, run: "2026-10",
        runSigned: false, payLines: null,
        headcounts: new Map<string, number>(), settlements: [], claims: [],
        recon: { loaded: false, signed: false, file: null },
        log: INITIAL.ledgerLog, books: booksPostings(INITIAL, mode) });
      expect(trialOf(l.journals, mode, true).balanced).toBe(true);
    }
    const h = d.headline();
    expect(String(h.netTotalFils)).toBe("93373094");
    expect(String(h.grossTotalFils)).toBe("93868094");
    expect(String(h.sifTotalFils)).toBe("90843094");
  });

  it("reminder rows: none untouched; one for a term ending in 20 days", () => {
    expect(dueReminders(start(), DAY)).toEqual([]);
    const s = add(start(), "tpl-gym-gold-m", "2025-11-16");
    const rows = dueReminders(s, DAY);
    expect(rows.map((c) => c.id)).toEqual([NEW_ID]);
    expect(dueReminders({ ...s, role: "employee" }, DAY)).toEqual([]);
  });
});

describe("sales invoicing ON: draft invoices", () => {
  it("a run makes one DRAFT with the same net and 5% VAT", () => {
    let s = add(start());
    const i0 = s.sales.invoices.length;
    s = go(s, { type: "subs-bill-run", through: DAY, ...base });
    // the two seeded contracts due today are billed in the same run
    expect(s.sales.invoices).toHaveLength(i0 + 3);
    const b = lastBill(s);
    const inv = s.sales.invoices.find((i) => i.id === b.invoiceId)!;
    expect(inv.state).toBe("draft");
    expect(inv.number).toBe("");
    const t = totalsOf(inv.lines, inv.date);
    expect(t.net).toBe(b.net);
    expect(t.vat).toBe(9_000);
    expect(t.total).toBe(189_000);
    expect(s.subs.contracts.at(-1)!.party.id).not.toBeNull();
    expect(mine(s)).toEqual([]); // a draft posts nothing
  });

  it("creates a customer once and reuses it by name", () => {
    let s = add(start());
    const c0 = s.sales.customers.length;
    s = go(s, { type: "subs-bill-run", through: DAY, ...base });
    expect(s.sales.customers).toHaveLength(c0 + 3);
    s = add(s, "tpl-gym-silver-m", "2026-10-01", "  harbour trading llc ");
    s = go(s, { type: "subs-bill-run", through: DAY, ...base });
    expect(s.sales.customers).toHaveLength(c0 + 3);
  });

  it("only new bills get drafts; a second run adds none for old ones", () => {
    let s = add(start());
    s = go(s, { type: "subs-bill-run", through: DAY, ...base });
    const n = s.sales.invoices.length;
    expect(go(s, { type: "subs-bill-run", through: DAY, ...base }))
      .toEqual(s);
    expect(s.sales.invoices).toHaveLength(n);
  });

  it("a zero-net bill makes no invoice", () => {
    let s = add(start());
    s = go(s, { type: "subs-bill-run", through: DAY, ...base });
    s = go(s, { type: "subs-plan-add", ...base, f: { name: "Tiny",
      nameAr: "x", cycle: "monthly", price: 10_000, termMonths: 12,
      taxCode: "SR" } });
    s = go(s, { type: "subs-change", id: NEW_ID, toPlanId: "plan-1",
      date: "2026-10-05", ...base });
    s = go(s, { type: "subs-bill-run", through: "2026-11-01", ...base });
    const mineBills = s.subs.bills.filter((x) => x.contractId === NEW_ID);
    for (const x of mineBills) {
      expect(x.invoiceId === null).toBe(x.net <= 0);
    }
  });
});

describe("sales invoicing OFF", () => {
  it("bill-run works, no draft, no journal, schedule kept", () => {
    adapter.uninstall();
    let s = add(start());
    const n = s.sales.invoices.length;
    s = go(s, { type: "subs-bill-run", through: DAY, ...base });
    expect(lastBill(s).invoiceId).toBeNull();
    expect(s.sales.invoices).toHaveLength(n);
    expect(mine(s)).toEqual([]);
    expect(booksPostings(s, "B").some((p) =>
      p.id.startsWith("auto:subs"))).toBe(false);
    setSalesPort(null);
  });
});

describe("deferred revenue through the books hook", () => {
  it("an issued invoice defers its net: Dr 4010, Cr 2420, balanced", () => {
    const s = issued();
    const b = lastBill(s);
    const p = mine(s);
    expect(p.map((x) => x.id)).toEqual([`auto:subs:defer:${b.id}`]);
    expect(p[0]!.lines.map((l) => [l.account, l.debit, l.credit]))
      .toEqual([["4010", BigInt(b.net), 0n], ["2420", 0n, BigInt(b.net)]]);
    expect(() => checkBalanced(p[0]!.lines.map((l, i) => ({
      account: l.account, debit: l.debit as never, credit: l.credit as never,
      no: i })) as never)).not.toThrow();
    expect(booksPostings(s, "B").filter((x) =>
      x.id.startsWith("auto:subs"))).toHaveLength(1);
  });

  it("recognise books each month once; sums add to the net", () => {
    let s = issued();
    const b = lastBill(s);
    s = go(s, { type: "subs-recognise", through: "2026-12-31", ...base });
    const recs = s.subs.recs;
    expect(recs.map((r) => r.month)).toEqual(["2026-10", "2026-11",
      "2026-12"]);
    expect(go(s, { type: "subs-recognise", through: "2026-12-31",
      ...base }).subs).toBe(s.subs);
    expect(dueRecs(s as never, "2026-12-31", "RR-9", hr)).toEqual([]);
    const ids = mine(s).map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain(`auto:subs:rec:${b.id}:2026-10`);
    // 2420 holds net less what is earned; 4010 net effect is the earned.
    const earned = recs.reduce((a, r) => a + r.amount, 0);
    expect(sum(s, "2420")).toBe(BigInt(earned - b.net));
    s = go(s, { type: "subs-recognise", through: "2027-12-31", ...base });
    expect(s.subs.recs.reduce((a, r) => a + r.amount, 0)).toBe(b.net);
    expect(sum(s, "2420")).toBe(0n);
    for (const p of mine(s)) {
      expect(p.lines.reduce((a, l) => a + l.debit - l.credit, 0n)).toBe(0n);
    }
  });

  it("taking the last run back removes its journals", () => {
    let s = issued();
    s = go(s, { type: "subs-recognise", through: "2026-11-30", ...base });
    const n = mine(s).length;
    s = go(s, { type: "subs-recognise", through: "2026-12-31", ...base });
    expect(mine(s).length).toBeGreaterThan(n);
    const first = s.subs.runs[0]!.id;
    // only the latest run may be taken back
    expect(go(s, { type: "subs-recognise-undo", run: first, by: hr }).subs)
      .toBe(s.subs);
    s = go(s, { type: "subs-recognise-undo", run: s.subs.runs[1]!.id,
      by: hr });
    expect(mine(s)).toHaveLength(n);
  });

  it("a void releases exactly what is still deferred", () => {
    let s = issued();
    const b = lastBill(s);
    s = go(s, { type: "subs-recognise", through: "2026-11-30", ...base });
    const earned = s.subs.recs.reduce((a, r) => a + r.amount, 0);
    s = go(s, { type: "sal-inv-void", id: b.invoiceId, reason: "Wrong",
      date: DAY, by: hr, on: DAY });
    const rel = mine(s).find((x) => x.id === `auto:subs:void:${b.id}`)!;
    expect(rel.lines[0]).toMatchObject({ account: "2420",
      debit: BigInt(b.net - earned) });
    expect(sum(s, "2420")).toBe(0n);
    // 4010 over sales (invoice, credit note) and subscriptions is nil.
    const all = booksPostings(s, "B").flatMap((x) => x.lines)
      .filter((l) => l.account === "4010")
      .reduce((a, l) => a + l.debit - l.credit, 0n);
    expect(all).toBe(0n);
    // no further revenue once voided
    expect(go(s, { type: "subs-recognise", through: "2027-12-31",
      ...base }).subs).toBe(s.subs);
  });

  it("a bill whose net differs from its invoice posts nothing", () => {
    const s = issued();
    const b = lastBill(s);
    const bent: DemoState = { ...s, subs: { ...s.subs, bills:
      s.subs.bills.map((x) => x.id === b.id ? { ...x, net: x.net + 1 }
        : x) } };
    expect(mine(bent)).toEqual([]);
    expect(go(bent, { type: "subs-recognise", through: "2026-12-31",
      ...base }).subs).toBe(bent.subs);
  });

  it("the whole ledger balances after a walk", () => {
    let s = issued();
    s = go(s, { type: "subs-recognise", through: "2026-12-31", ...base });
    for (const mode of ["B", "S"] as const) {
      const l = buildLedger({ today: DAY, mode, run: "2026-10",
        runSigned: false, payLines: null,
        headcounts: new Map<string, number>(), settlements: [], claims: [],
        recon: { loaded: false, signed: false, file: null },
        log: s.ledgerLog, books: booksPostings(s, mode) });
      expect(trialOf(l.journals, mode, true).balanced).toBe(true);
    }
  });
});

describe("a fifth template, as pure data, needs no code", () => {
  it("goes plan -> contract -> bill -> draft -> issue -> postings", () => {
    const pet = { id: "pet-care", name: "Pet care", nameAr: "رعاية الحيوانات",
      offer: "Plans", offerAr: "باقات", remindDays: 14,
      ownerRole: "hr" as const, plans: [{ key: "yearly", name: "Yearly care",
        nameAr: "رعاية سنوية", cycle: "annual" as const, price: 600_000,
        termMonths: 12, taxCode: "SR" as const }] };
    let s = start();
    for (const x of pet.plans) {
      s = go(s, { type: "subs-plan-add", ...base, f: { name: x.name,
        nameAr: x.nameAr, cycle: x.cycle, price: x.price,
        termMonths: x.termMonths, taxCode: x.taxCode } } as SubsAction);
    }
    s = add(s, "plan-1", "2026-10-01", "Paws LLC");
    s = go(s, { type: "subs-bill-run", through: DAY, ...base });
    const id = lastBill(s).invoiceId!;
    expect(s.sales.invoices.find((i) => i.id === id)!.state).toBe("draft");
    s = go(s, { type: "sal-inv-submit", id, by: hr, dupReason: "" });
    s = go(s, { type: "sal-inv-decide", id, verdict: "sign-off", by: gm,
      on: DAY, reason: "" }, "gm");
    expect(mine(s)).toHaveLength(1);
    expect(mine(s)[0]!.lines[0]!.debit).toBe(600_000n);
  });
});

describe("period locks in a revenue run", () => {
  const lockNov = [{ kind: "period-ask", seq: 1, by: "a", on: DAY,
    period: "2026-11", to: "soft-closed", reason: "close", posted: [] },
  { kind: "period-decide", seq: 2, by: "b", on: DAY, of: 1,
    verdict: "sign", note: "" },
  { kind: "period-ask", seq: 3, by: "a", on: DAY, period: "2026-11",
    to: "closed", reason: "close", posted: [] },
  { kind: "period-decide", seq: 4, by: "b", on: DAY, of: 3,
    verdict: "sign", note: "" }] as never;

  it("skips a locked month's row and books the others", () => {
    const s0 = { ...issued(), ledgerLog: lockNov } as DemoState;
    const s = go(s0, { type: "subs-recognise", through: "2027-01-31",
      ...base });
    expect(s.subs.recs.map((r) => r.month)).toEqual(["2026-10",
      "2026-12", "2027-01"]);
    expect(s.subs.runs).toHaveLength(1);
    expect(s.subs.runs[0]!.count).toBe(3);
  });

  it("a run with only locked rows left changes nothing", () => {
    const s0 = { ...issued(), ledgerLog: lockNov } as DemoState;
    // Through 30 Nov: October books, November is locked.
    const s1 = go(s0, { type: "subs-recognise", through: "2026-11-30",
      ...base });
    expect(s1.subs.recs.map((r) => r.month)).toEqual(["2026-10"]);
    // Nothing else is due that is open: the same state comes back.
    expect(go(s1, { type: "subs-recognise", through: "2026-11-30",
      ...base }).subs).toBe(s1.subs);
  });
});
