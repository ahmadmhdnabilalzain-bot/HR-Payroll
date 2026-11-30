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
import { STOCK_BLANK, type StockState } from "../../src/stock/model";
import { stockOpening, stockPostings } from "../../src/stock/postings";
import { OPENING_VALUE, SEED_TRANSIT } from "../../src/stock/seed";
import type { StockAction } from "../../src/stock/state";
import { totalValue, valuation, world } from "../../src/stock/world";

const d = buildDemoData();
const hr = personFor(d, "hr");
const DAY = d.payCalendar().asOf;
const as = (role: Role, s: DemoState = INITIAL): DemoState =>
  ({ ...s, role });
const LEAK = /AED|\d,\d{3}|\bAE\d{2}[\s\d*]*\d{4}\b|\d{15}/;

interface Walk { s: DemoState; trail: string[] }
/** One action as the app does it: the state, then its audit line. */
function go(w: Walk, role: Role, a: StockAction): Walk {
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
  books: stockPostings(s, mode), opening: stockOpening(s, mode) });

const item = (code: string, reorder = 5): StockAction => ({ type:
  "stk-item-add", fields: { code, name: `Walk ${code}`, nameAr: "",
  unit: "each", reorder, cat: "office", max: 0, note: "" }, by: hr, on: DAY });
const inn = (id: string, qty: number, c: number, date = DAY): StockAction =>
  ({ type: "stk-in", itemId: id, qty, unitCost: c, source: "supplier",
    ref: "Acme Supplies", date, by: hr, on: DAY });
const out = (id: string, qty: number): StockAction => ({ type: "stk-out",
  itemId: id, qty, reason: "sale", ref: "INV-77", date: DAY, by: hr,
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

  it("posts nothing; its three low items show in the count only", () => {
    for (const mode of ["B", "S"] as const) {
      expect(stockPostings(INITIAL, mode)).toEqual([]);
    }
    for (const role of ["hr", "gm", "it", "manager", "employee"] as const) {
      const n = inboxNotes(d, as(role)).filter((x) => /^stk-/.test(x.id));
      const t = inboxTasks(d, as(role)).filter((x) => /^stk-/.test(x.id));
      const seen = role === "hr" || role === "gm";
      // Low from the start, so quiet on Home: Home's counts are as before.
      expect([n.length, t.length]).toEqual([0, 0]);
      for (const a of ALL_AREAS.filter((y) => y.id.startsWith("stock."))) {
        const c = a.count?.({ data: d, state: as(role) }) ?? null;
        expect(c).toBe(seen && a.id === "stock.low" ? 3 : null);
      }
    }
    expect(() => JSON.stringify(INITIAL.stock)).not.toThrow();
  });

  it("no live stock journal until someone moves some; the opening "
    + "count is the demo opening", () => {
    const l = buildLedger(src(INITIAL, "B"));
    expect(l.journals.filter((j) => j.source === "stock")).toEqual([]);
    expect(l.journals.map((j) => j.id)).toEqual(["open:stock:count"]);
    expect(accountLines(l.journals, "1320").at(-1)?.running)
      .toBe(BigInt(OPENING_VALUE));
  });
});

describe("a stock walk reaches the ledger", () => {
  it("item, stock in, stock out, adjustments, a take-back", () => {
    w = go(w, "hr", item("WLK-1"));
    w = go(w, "hr", inn("item-1", 10, 1_000));
    w = go(w, "hr", inn("item-1", 10, 2_000));
    w = go(w, "gm", out("item-1", 5));
    w = go(w, "hr", { type: "stk-adjust", itemId: "item-1", qty: 2,
      reason: "damaged", note: "Water damage", unitCost: null, date: DAY,
      by: hr, on: DAY });
    w = go(w, "hr", { type: "stk-adjust", itemId: "item-1", qty: 1,
      reason: "count-up", note: "Found on the shelf", unitCost: null,
      date: DAY, by: hr, on: DAY });
    w = go(w, "hr", { type: "stk-void", id: "mov-4", note: "Not damaged",
      date: DAY, by: hr, on: DAY });
    expect(w.s.stock.moves).toHaveLength(6);
    expect(w.trail).toEqual(["pay.stock-item-added", "pay.stock-in",
      "pay.stock-in", "pay.stock-out", "pay.stock-adjusted",
      "pay.stock-adjusted", "pay.stock-voided"]);
  });

  it("one balanced journal per movement, with stable ids", () => {
    const posts = stockPostings(w.s, "B");
    expect(posts.map((x) => x.id)).toEqual(w.s.stock.moves.map((m) =>
      `auto:stock:mov:${m.id}`));
    const sides = posts.map((x) => x.lines.map((l) => l.account +
      (l.debit > 0n ? "D" : "C")));
    expect(sides).toEqual([["1320D", "2020C"], ["1320D", "2020C"],
      ["5510D", "1320C"], ["5520D", "1320C"], ["1320D", "5520C"],
      ["1320D", "5520C"]]);
    for (const x of posts) {
      expect(() => checkBalanced(x.lines.map((l, i) => ({ account:
        l.account, debit: l.debit as never, credit: l.credit as never,
        no: i })) as never)).not.toThrow();
    }
  });

  it("posts once however often the ledger is rebuilt; the trial " +
    "balance balances; accounts exist in the mode", () => {
    for (const mode of ["B", "S"] as const) {
      const a = buildLedger(src(w.s, mode));
      const b = buildLedger(src(w.s, mode));
      const mine = a.journals.filter((j) => j.source === "stock");
      expect(mine).toHaveLength(6);
      expect(mine.map((j) => j.id)).toEqual(b.journals.filter((j) =>
        j.source === "stock").map((j) => j.id));
      expect(new Set(mine.map((j) => j.id)).size).toBe(6);
      expect(trialOf(a.journals, mode, true).balanced).toBe(true);
      expect(a.exceptions).toEqual([]);
      const open = new Set(accountsFor(mode).map((x) => x.code));
      for (const j of mine) {
        for (const l of j.lines) expect(open.has(l.account)).toBe(true);
      }
    }
  });

  it("the valuation of new stock equals the trial balance 1320", () => {
    const l = buildLedger(src(w.s, "B"));
    const books = accountLines(l.journals, "1320").at(-1)?.running ?? 0n;
    const rows = valuation(world(w.s.stock), DAY);
    const mine = rows.find((r) => r.item.code === "WLK-1")!;
    // The seeded opening stock (in transit included) is in the books
    // too (the demo opening), so the new item is the balance less it.
    expect(BigInt(mine.value)).toBe(books - BigInt(OPENING_VALUE));
    expect(BigInt(totalValue(rows) + SEED_TRANSIT)).toBe(books);
  });

  it("selling new stock lowers the books by the same as the report",
    () => {
      let v = go({ s: INITIAL, trail: [] }, "hr", item("SEL-1"));
      v = go(v, "hr", inn("item-1", 20, 9_000));
      v = go(v, "hr", out("item-1", 10));
      v = go(v, "hr", inn("item-1", 5, 9_000));
      const l = buildLedger(src(v.s, "B"));
      const books = accountLines(l.journals, "1320").at(-1)?.running ?? 0n;
      const rows = valuation(world(v.s.stock), DAY);
      expect(BigInt(totalValue(rows) + SEED_TRANSIT)).toBe(books);
    });

  it("taking back removes nothing: it posts its own reversing journal",
    () => {
      const l = buildLedger(src(w.s, "B"));
      const v = l.journals.find((j) => j.id === "auto:stock:mov:mov-6")!;
      expect(l.journals.find((j) => j.id === "auto:stock:mov:mov-4"))
        .toBeDefined();
      expect(v.lines.map((x) => [x.account, x.debit > 0n]))
        .toEqual([["1320", true], ["5520", false]]);
    });
});

describe("the period lock is honoured", () => {
  it("a movement dated in a closed month is refused in the module", () => {
    const before = go({ s: INITIAL, trail: [] }, "hr", item("LCK-1"));
    const bad = go(before, "hr", inn("item-1", 5, 100, "2026-09-15"));
    expect(bad.s.stock).toBe(before.s.stock);
    expect(bad.trail).toEqual(before.trail);
  });

  it("and one forced into the state is never posted into that month",
    () => {
      const base = go({ s: INITIAL, trail: [] }, "hr", item("LCK-2")).s;
      const forced: StockState = { ...base.stock, moves: [{ id: "mov-1",
        itemId: "item-1", locId: "loc-s1", xfer: null, po: null,
        res: null, kind: "in", date: "2026-09-15", qty: 1, dir: 1,
        value: 500, unitCost: 500, reason: "supplier", ref: "X", note: "",
        voids: null, by: hr, on: DAY }] };
      const s = { ...base, stock: forced };
      const l = buildLedger(src(s, "B"));
      for (const j of l.journals.filter((x) => x.source === "stock")) {
        expect(j.period).not.toBe("2026-09");
      }
    });
});

describe("audit, notes and tasks", () => {
  it("every action wrote one audit line, with no amount or number of " +
    "pay", () => {
    expect(w.s.auditAdded.filter((a) => a.action.startsWith("pay.stock-")))
      .toHaveLength(7);
    for (const a of w.s.auditAdded) expect(a.summary).not.toMatch(LEAK);
  });

  it("a refused step writes no audit line", () => {
    const again = go(w, "hr", out("item-1", 9_999));
    expect(again.s.stock).toBe(w.s.stock);
    expect(again.trail).toEqual(w.trail);
    const nameless = go(w, "hr", { ...item("WLK-1") });
    expect(nameless.trail).toEqual(w.trail);
  });

  it("a low item tells HR and the GM, not the IT manager, and holds no " +
    "amount", () => {
    let v: Walk = { s: INITIAL, trail: [] };
    v = go(v, "hr", item("LOW-9"));
    v = go(v, "hr", inn("item-1", 10, 1_000));
    v = go(v, "hr", out("item-1", 9));
    for (const role of ["hr", "gm"] as const) {
      const n = inboxNotes(d, as(role, v.s)).filter((x) =>
        /^stk-low-note/.test(x.id));
      const t = inboxTasks(d, as(role, v.s)).filter((x) =>
        /^stk-low-task/.test(x.id));
      expect(n).toHaveLength(1);
      expect(t).toHaveLength(1);
      for (const i of [0]) {
        expect(`${n[i]!.title} ${n[i]!.body} ${t[i]!.title} ` +
          `${t[i]!.detail}`).not.toMatch(LEAK);
      }
      const low = ALL_AREAS.find((a) => a.id === "stock.low")!;
      expect(low.count?.({ data: d, state: as(role, v.s) })).toBe(4);
    }
    for (const role of ["it", "manager", "employee"] as const) {
      expect(inboxNotes(d, as(role, v.s)).filter((x) =>
        /^stk-/.test(x.id))).toEqual([]);
    }
    // Not an approvals decision.
    expect(waitingCount(d, as("hr", v.s))).toBe(4);
  });
});
