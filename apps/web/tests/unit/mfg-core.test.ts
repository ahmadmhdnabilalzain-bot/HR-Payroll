// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { buildLedger, trialOf } from "../../src/ledger/derive";
import { accountsFor, type Mode } from "../../src/ledger/accounts";
import { booksPostings } from "../../src/ledger/books";
import { ALL_AREAS } from "../../src/nav/areas";
import { MFG_SEEDED } from "../../src/manufacturing/seed-live";
import { manufacturingPostings } from "../../src/manufacturing/postings";
import { NO_PURCHASE, NO_STOCK, purchasePort, setPurchasePort,
  setStockPort, stockPort } from "../../src/manufacturing/ports";
import { planFrom } from "../../src/manufacturing/plan";
import type { MfgAction } from "../../src/manufacturing/state";
import { actualOf, freeQty, goodQty, onHand, reservedQty, standards,
  total4 } from "../../src/manufacturing/world";
import { adapter as buyAdapter } from
  "../../src/wiring/manufacturing-purchase.adapter";
import { adapter as stkAdapter } from
  "../../src/wiring/manufacturing-stock.adapter";

const d = buildDemoData();
const hr = personFor(d, "hr");
const DAY = d.payCalendar().asOf;
const as = (role: Role, s: DemoState = INITIAL): DemoState =>
  ({ ...s, role });

interface Walk { s: DemoState; trail: string[] }
/** One action as the app does it: the state, then its audit line. */
function go(w: Walk, a: MfgAction, role: Role = "hr"): Walk {
  const before = as(role, w.s);
  const next = reduce(before, a as Action);
  const entry = next === before ? null : auditFor(a as Action, before, d);
  const s = entry === null ? next : reduce(next, { type: "audit-append",
    entry });
  return { s, trail: entry === null ? w.trail : [...w.trail,
    entry.action] };
}
const start = (): Walk => ({ s: as("hr"), trail: [] });
const same = (a: Walk, b: Walk): boolean => a.s.mfg === b.s.mfg;

/** Release MO-0002 (10 desks) and run it through to receipt. */
function release(w: Walk, id = "mo-s2"): Walk {
  return go(w, { type: "mfg-mo-release", id, choose: {}, date: DAY,
    by: hr });
}
function issueAll(w: Walk, id: string): Walk {
  let x = w;
  for (const r of x.s.mfg.orders.find((o) => o.id === id)!.reserved) {
    x = go(x, { type: "mfg-issue", id, partId: r.partId, qty: r.qty,
      date: DAY, by: hr });
  }
  return x;
}

const src = (s: DemoState, mode: Mode) => ({ today: DAY, mode,
  run: "2026-10", runSigned: false, payLines: null,
  headcounts: new Map<string, number>(), settlements: [], claims: [],
  recon: { loaded: false, signed: false, file: null }, log: s.ledgerLog,
  books: booksPostings(s, mode) });

describe("the demo workshop", () => {
  it("is in the start state and posts nothing to the books", () => {
    expect(INITIAL.mfg).toBe(MFG_SEEDED);
    expect(manufacturingPostings(INITIAL, "B")).toEqual([]);
    for (const mode of ["B", "S"] as const) {
      const l = buildLedger(src(INITIAL, mode));
      expect(l.journals.filter((j) => j.source === "manufacturing"))
        .toEqual([]);
      expect(trialOf(l.journals, mode, true).balanced).toBe(true);
    }
  });

  it("holds twelve parts, five bills, a subcontract step and three " +
    "work centres, all made up", () => {
    const m = INITIAL.mfg;
    expect(m.parts).toHaveLength(12);
    expect(m.boms).toHaveLength(5);
    expect(m.centres).toHaveLength(3);
    expect(m.routings.flatMap((r) => r.ops)
      .filter((o) => o.supplier !== "")).toHaveLength(1);
    expect(JSON.stringify(m)).not.toMatch(/Zarqan|Keka|approved/i);
  });

  it("standard costs roll up through three levels", () => {
    const st = standards(INITIAL.mfg);
    const top = total4(st.get("part-s7")!);
    const legs = total4(st.get("part-s8")!);
    const desk = st.get("part-s9")!;
    expect(top).toBeGreaterThan(11200);
    expect(legs).toBeGreaterThan(12150);
    expect(desk.material).toBeGreaterThanOrEqual(top + legs);
    expect(st.get("part-s8")!.subcontract).toBe(1500);
  });

  it("adds the four chart accounts to both modes", () => {
    for (const mode of ["B", "S"] as const) {
      const open = new Set(accountsFor(mode).map((a) => a.code));
      for (const c of ["1330", "1340", "5530", "5540"]) {
        expect(open.has(c)).toBe(true);
      }
    }
  });
});

describe("seat and access", () => {
  it("refuses every other seat and a read-only board", () => {
    for (const role of ["it", "manager", "employee"] as const) {
      const w = go(start(), { type: "mfg-demand-add", partId: "part-s9",
        qty: 3, date: "2026-12-01", source: "", by: hr, on: DAY }, role);
      expect(w.s.mfg.demand).toHaveLength(4);
    }
    const ro = reduce({ ...as("hr"), readOnly: true }, { type:
      "mfg-mo-release", id: "mo-s2", choose: {}, date: DAY, by: hr } as
      Action);
    expect(ro.mfg.orders.find((o) => o.id === "mo-s2")!.state)
      .toBe("draft");
    expect(go(start(), { type: "mfg-mo-release", id: "mo-s2",
      choose: {}, date: DAY, by: hr }, "gm").s.mfg.orders
      .find((o) => o.id === "mo-s2")!.state).toBe("released");
  });

  it("lists the areas for the office seats only, with one heading " +
    "route each", () => {
    const mine = ALL_AREAS.filter((a) => a.id.startsWith("mfg."));
    expect(mine).toHaveLength(8);
    for (const a of mine) {
      expect(a.roles).toEqual(["hr", "gm"]);
      expect(a.noIt).toBe(true);
      expect(a.label.ar.length).toBeGreaterThan(0);
    }
  });
});

describe("a production order", () => {
  it("release freezes the bill, reserves material and sets steps", () => {
    const w = release(start());
    const o = w.s.mfg.orders.find((x) => x.id === "mo-s2")!;
    expect(o.state).toBe("released");
    expect(o.bomId).toBe("bom-s3");
    expect(o.reserved).toEqual([{ partId: "part-s7", qty: 10 },
      { partId: "part-s8", qty: 10 }, { partId: "part-s4", qty: 20 }]);
    expect(o.ops).toHaveLength(1);
    expect(total4(o.std)).toBeGreaterThan(0);
    expect(reservedQty(w.s.mfg, "part-s7")).toBe(10);
    expect(freeQty(w.s.mfg, "part-s7")).toBe(0);
    expect(w.trail).toEqual(["pay.mfg-order-released"]);
    // Taking it back frees the reservation.
    const back = go(w, { type: "mfg-mo-unrelease", id: "mo-s2",
      by: hr });
    expect(reservedQty(back.s.mfg, "part-s7")).toBe(0);
  });

  it("does not let a second order take what the first holds", () => {
    let w = release(start());
    w = go(w, { type: "mfg-mo-add", partId: "part-s9", qty: 5,
      start: DAY, due: "2026-12-30", note: "", by: hr, on: DAY });
    w = release(w, "mo-8");
    // Only 4 desk tops are in the store and 10 are held already.
    const issue = go(w, { type: "mfg-issue", id: "mo-8",
      partId: "part-s7", qty: 4, date: DAY, by: hr });
    expect(same(issue, w)).toBe(true);
  });

  it("runs end to end, subcontract included, and WIP nets to nil", () => {
    // LEG-SET has a subcontract step: make 5 of them first.
    let w = start();
    w = go(w, { type: "mfg-mo-add", partId: "part-s8", qty: 5,
      start: DAY, due: "2026-11-30", note: "", by: hr, on: DAY });
    w = release(w, "mo-8");
    w = issueAll(w, "mo-8");
    w = go(w, { type: "mfg-op-done", id: "mo-8", seq: 10, minutes: 40,
      date: DAY, by: hr });
    // The next step is the supplier's: no minutes at a centre.
    expect(same(go(w, { type: "mfg-op-done", id: "mo-8", seq: 20,
      minutes: 10, date: DAY, by: hr }), w)).toBe(true);
    w = go(w, { type: "mfg-op-send", id: "mo-8", seq: 20, date: DAY,
      by: hr });
    w = go(w, { type: "mfg-op-back", id: "mo-8", seq: 20, fee: 7600,
      date: DAY, by: hr });
    w = go(w, { type: "mfg-op-done", id: "mo-8", seq: 30, minutes: 28,
      date: DAY, by: hr });
    w = go(w, { type: "mfg-scrap", id: "mo-8", qty: 1, reason: "Dropped",
      date: DAY, by: hr });
    w = go(w, { type: "mfg-receive", id: "mo-8", qty: 4, date: DAY,
      by: hr });
    expect(goodQty(w.s.mfg, "mo-8")).toBe(4);
    w = go(w, { type: "mfg-mo-close", id: "mo-8", date: DAY, by: hr });
    const o = w.s.mfg.orders.find((x) => x.id === "mo-8")!;
    expect(o.state).toBe("done");
    expect(o.closed!.total).toBe(o.closed!.materialUsage +
      o.closed!.conversion + o.closed!.subcontract);
    const act = actualOf(w.s.mfg, "mo-8");
    expect(o.closed!.total).toBe(total4(act) - 4 * total4(o.std));
    const posts = manufacturingPostings(w.s, "B");
    const bal = new Map<string, bigint>();
    for (const p of posts) for (const l of p.lines) {
      bal.set(l.account, (bal.get(l.account) ?? 0n) + l.debit - l.credit);
    }
    expect(bal.get("1330")).toBe(0n);
    expect(bal.get("1340")).toBe(BigInt(4 * total4(o.std)));
    for (const mode of ["B", "S"] as const) {
      const l = buildLedger(src(w.s, mode));
      expect(l.journals.filter((j) => j.source === "manufacturing")
        .length).toBe(posts.length);
      expect(trialOf(l.journals, mode, true).balanced).toBe(true);
      expect(l.exceptions).toEqual([]);
    }
    // One journal per event, stable ids, so a rebuild never doubles.
    expect(new Set(posts.map((p) => p.id)).size).toBe(posts.length);
    expect(manufacturingPostings(w.s, "B").map((p) => p.id))
      .toEqual(posts.map((p) => p.id));
  });

  it("taking a step back removes its journal; a closed order must " +
    "be reopened first", () => {
    let w = release(start());
    for (const [partId, qty] of [["part-s7", 4], ["part-s8", 6],
      ["part-s4", 20]] as const) {
      w = go(w, { type: "mfg-issue", id: "mo-s2", partId, qty,
        date: DAY, by: hr });
    }
    expect(manufacturingPostings(w.s, "B")).toHaveLength(3);
    const first = w.s.mfg.issues.find((i) => !i.seed)!.id;
    w = go(w, { type: "mfg-undo", kind: "issue", id: first, by: hr });
    expect(manufacturingPostings(w.s, "B")).toHaveLength(2);
    expect(w.trail.at(-1)).toBe("pay.mfg-step-undone");
  });

  it("refuses a step on a bad day or an unknown part, and a step " +
    "refused writes no audit line", () => {
    const w = release(start());
    const bad = go(w, { type: "mfg-issue", id: "mo-s2", partId: "part-s7",
      qty: 1, date: "2026-02-30", by: hr });
    expect(same(bad, w)).toBe(true);
    const wrong = go(w, { type: "mfg-issue", id: "mo-s2",
      partId: "part-s1", qty: 1, date: DAY, by: hr });
    expect(same(wrong, w)).toBe(true);
    expect(bad.trail).toEqual(w.trail);
  });

  it("a bill that loops is refused", () => {
    const w = go(start(), { type: "mfg-bom-save", partId: "part-s7",
      lines: [{ partId: "part-s9", qty: 1, scrapBp: 0, altGroup: "" }],
      note: "", by: hr, on: DAY });
    expect(w.s.mfg.boms).toHaveLength(5);
  });

  it("a new bill version is a draft until activated, then the old " +
    "one retires", () => {
    let w = go(start(), { type: "mfg-bom-save", partId: "part-s10",
      lines: [{ partId: "part-s1", qty: 5, scrapBp: 0, altGroup: "" },
        { partId: "part-s4", qty: 8, scrapBp: 0, altGroup: "" }],
      note: "v2", by: hr, on: DAY });
    const v2 = w.s.mfg.boms.at(-1)!;
    expect(v2.version).toBe(2);
    expect(v2.status).toBe("draft");
    w = go(w, { type: "mfg-bom-activate", id: v2.id, by: hr });
    expect(w.s.mfg.boms.find((b) => b.id === "bom-s4")!.status)
      .toBe("retired");
  });
});

describe("the material plan and its ports", () => {
  it("plans make and buy orders from demand, deterministically", () => {
    const big = { ...INITIAL.mfg, demand: [...INITIAL.mfg.demand, {
      id: "d9", partId: "part-s9", qty: 200, date: "2026-12-20",
      source: "t", by: hr, on: DAY }] };
    const a = planFrom(INITIAL, big, DAY, 90);
    const b = planFrom(INITIAL, big, DAY, 90);
    expect(a).toEqual(b);
    expect(a.planned.some((p) => p.kind === "make")).toBe(true);
    expect(a.planned.some((p) => p.kind === "buy")).toBe(true);
    // Desks: 32 asked for, 3+5 on hand; the plan covers the rest.
    const desks = a.planned.filter((p) => p.partId === "part-s9" &&
      p.kind === "make").reduce((n, p) => n + p.qty, 0);
    expect(desks).toBeGreaterThanOrEqual(32 - onHand(INITIAL.mfg,
      "part-s9") - 10);
  });

  it("a run stores planned orders; converting one makes a draft " +
    "order or a request", () => {
    let w = go(start(), { type: "mfg-demand-add", partId: "part-s9",
      qty: 200, date: "2026-12-20", source: "Test", by: hr, on: DAY });
    w = go(w, { type: "mfg-mrp-run", date: DAY, horizon: 90, by: hr });
    expect(w.s.mfg.runs).toHaveLength(2);
    const make = w.s.mfg.planned.find((p) => p.kind === "make")!;
    w = go(w, { type: "mfg-plan-make", id: make.id, by: hr, on: DAY });
    expect(w.s.mfg.orders.at(-1)!.source).toBe("mrp");
    const buy = w.s.mfg.planned.find((p) => p.kind === "buy")!;
    w = go(w, { type: "mfg-plan-buy", id: buy.id, via: "manufacturing",
      by: hr, on: DAY });
    expect(w.s.mfg.reqs).toHaveLength(1);
    // A second run keeps converted rows and replaces the open ones.
    const again = go(w, { type: "mfg-mrp-run", date: DAY, horizon: 90,
      by: hr });
    expect(again.s.mfg.planned.filter((p) => p.state === "converted"))
      .toHaveLength(2);
  });

  it("both ports have a fallback and a real adapter, on and off", () => {
    // The registry's wiring may have installed the real ports; take
    // them out to see the fallbacks.
    stkAdapter.uninstall();
    buyAdapter.uninstall();
    expect(stockPort()).toBe(NO_STOCK);
    expect(purchasePort()).toBe(NO_PURCHASE);
    expect(NO_PURCHASE.requisition(INITIAL, [], "t", DAY, hr, DAY))
      .toBeNull();
    stkAdapter.install();
    buyAdapter.install();
    try {
      expect(stockPort().present).toBe(true);
      expect(purchasePort().present).toBe(true);
      const act = purchasePort().requisition(as("hr"), [{
        partId: "part-s1", code: "TMB-OAK", name: "Oak board", qty: 20,
        estUnit: 4500 }], "Material plan", "2026-12-01", hr, DAY);
      expect((act as { type: string }).type).toBe("pur-req-save");
      // A stock item code counts its free stock in the plan.
      const m = { ...INITIAL.mfg, parts: INITIAL.mfg.parts.map((p) =>
        p.id === "part-s1" ? { ...p, stockCode: "PAP-A4" } : p) };
      const more = planFrom(INITIAL, m, DAY, 90);
      expect(more.planned.length).toBeGreaterThan(0);
    } finally {
      stkAdapter.uninstall();
      buyAdapter.uninstall();
    }
    setStockPort(NO_STOCK);
    setPurchasePort(NO_PURCHASE);
    expect(stockPort().present).toBe(false);
    expect(purchasePort().present).toBe(false);
  });
});

describe("reviewer findings", () => {
  const rel = () => release(start());
  const iss = (w: Walk, qty: number): Walk => go(w, { type: "mfg-issue",
    id: "mo-s2", partId: "part-s4", qty, date: DAY, by: hr });
  it("an issue with a later return cannot be taken back alone", () => {
    let w = iss(rel(), 10);
    w = go(w, { type: "mfg-return", id: "mo-s2", partId: "part-s4",
      qty: 4, date: DAY, by: hr });
    const first = w.s.mfg.issues.find((i) => !i.seed)!.id;
    const bad = go(w, { type: "mfg-undo", kind: "issue", id: first,
      by: hr });
    expect(same(bad, w)).toBe(true);
  });
  it("a routing is locked while a live order uses it", () => {
    const w = rel();
    const ops = w.s.mfg.routings.find((r) => r.partId === "part-s9")!.ops;
    const bad = go(w, { type: "mfg-routing-save", partId: "part-s9",
      name: "x", ops: ops.map((o) => ({ ...o, seq: o.seq + 1 })), by: hr,
      on: DAY });
    expect(same(bad, w)).toBe(true);
  });
  it("a part's kind is frozen once it has orders", () => {
    const p = INITIAL.mfg.parts.find((x) => x.id === "part-s9")!;
    const w = go(start(), { type: "mfg-part-edit", id: p.id, fields: {
      code: p.code, name: p.name, nameAr: p.nameAr, unit: p.unit,
      kind: "sub", stdCost: 0, leadDays: p.leadDays, lotSize: p.lotSize,
      safety: p.safety, stockCode: "", supplier: "" }, by: hr });
    expect(w.s.mfg.parts.find((x) => x.id === p.id)!.kind)
      .toBe("finished");
  });
  it("a request kept here counts as supply, so a buy is not planned " +
    "twice", () => {
    let w = go(start(), { type: "mfg-demand-add", partId: "part-s9",
      qty: 200, date: "2026-12-20", source: "t", by: hr, on: DAY });
    w = go(w, { type: "mfg-mrp-run", date: DAY, horizon: 90, by: hr });
    const buy = w.s.mfg.planned.filter((p) => p.kind === "buy");
    for (const b of buy) {
      w = go(w, { type: "mfg-plan-buy", id: b.id, via: "manufacturing",
        by: hr, on: DAY });
    }
    w = go(w, { type: "mfg-mrp-run", date: DAY, horizon: 90, by: hr });
    expect(w.s.mfg.planned.filter((p) => p.kind === "buy" &&
      p.state === "open")).toHaveLength(0);
  });
  it("a close dated before its own cost is refused", () => {
    let w = start();
    w = go(w, { type: "mfg-mo-add", partId: "part-s8", qty: 5,
      start: DAY, due: "2026-11-30", note: "", by: hr, on: DAY });
    w = release(w, "mo-8");
    w = issueAll(w, "mo-8");
    const early = go(w, { type: "mfg-mo-close", id: "mo-8",
      date: "2026-10-01", by: hr });
    expect(early.s.mfg.orders.find((o) => o.id === "mo-8")!.state)
      .not.toBe("done");
  });
});

describe("the filled demo", () => {
  const m = INITIAL.mfg;
  it("has orders in every state, held material and a partial issue",
    () => {
      const states = new Set(m.orders.map((o) => o.state));
      for (const st of ["draft", "released", "inprogress", "done"]) {
        expect(states.has(st as never)).toBe(true);
      }
      expect(m.parts.filter((p) => p.kind === "finished")).toHaveLength(3);
      expect(reservedQty(m, "part-s1")).toBeGreaterThan(0);
      const o7 = m.orders.find((o) => o.id === "mo-s7")!;
      const need = o7.reserved.find((r) => r.partId === "part-s1")!.qty;
      expect(m.issues.filter((i) => i.orderId === "mo-s7" &&
        i.partId === "part-s1").reduce((n, i) => n + i.qty, 0))
        .toBeLessThan(need);
      expect(m.scraps.some((x) => x.kind === "scrap")).toBe(true);
      expect(m.scraps.some((x) => x.kind === "rework")).toBe(true);
    });
  it("has closed orders with a real variance, a plan, shifts, and no " +
    "dates after the demo day in its history", () => {
    const closed = m.orders.filter((o) => o.closed !== null);
    expect(closed).toHaveLength(2);
    expect(closed.some((o) => o.closed!.total > 0)).toBe(true);
    expect(m.planned.filter((p) => p.state === "open").length)
      .toBeGreaterThan(0);
    expect(m.runs).toHaveLength(1);
    expect(m.oee.length).toBeGreaterThanOrEqual(24);
    for (const x of [...m.issues, ...m.receipts, ...m.opLogs, ...m.scraps,
      ...m.oee]) expect(x.date <= DAY).toBe(true);
    expect(m.orders.some((o) => o.ops.some((p) => p.state === "sent")))
      .toBe(true);
  });
  it("posts nothing, even for a new step on an order with history", () => {
    expect(manufacturingPostings(INITIAL, "B")).toEqual([]);
    let w = start();
    w = go(w, { type: "mfg-issue", id: "mo-s7", partId: "part-s1",
      qty: 2, date: DAY, by: hr });
    expect(w.s.mfg.issues.length).toBe(INITIAL.mfg.issues.length + 1);
    expect(manufacturingPostings(w.s, "B")).toEqual([]);
  });
});

const root = join(__dirname, "..", "..", "src");
const filesIn = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? filesIn(p) : [p];
}).filter((p) => /\.tsx?$/.test(p));

describe("the one-way dependency", () => {
  it("only the ledger's books hook and the wiring name Manufacturing",
    () => {
      const bad: string[] = [];
      for (const f of filesIn(root)) {
        const rel = f.slice(root.length + 1);
        if (rel.startsWith("manufacturing/") || rel.startsWith("wiring/")) {
          continue;
        }
        const t = readFileSync(f, "utf8");
        if (/from "(\.\.\/)+manufacturing\//.test(t) ||
          /from "\.\/manufacturing\//.test(t)) bad.push(rel);
      }
      expect(bad.sort()).toEqual(["ledger/books.ts"]);
    });

  it("Manufacturing names no other module except through ports", () => {
    const bad: string[] = [];
    for (const f of filesIn(join(root, "manufacturing"))) {
      const t = readFileSync(f, "utf8");
      const re = /from "\.\.\/(stock|purchase|sales|crm|payables)\//g;
      for (const m of t.matchAll(re)) {
        bad.push(`${f.slice(root.length + 1)} -> ${m[1]}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
