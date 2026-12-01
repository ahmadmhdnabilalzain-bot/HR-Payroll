import { describe, expect, it } from "vitest";
import { ledgerFils } from "@payroll/engine";
import { contractProblems } from "../../src/components/explain/types";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { waitingRows } from "../../src/home/waiting";
import { buildLedger, type Journal, type Sources }
  from "../../src/ledger/derive";
import { LEDGER_INITIAL, reduceLedger, type LedgerSlice }
  from "../../src/ledger/state";
import { financeHolder } from "../../src/payrun/flow/view";
import { ctReadyFor, ctView } from "../../src/taxreturns/ct";
import { ctLines } from "../../src/taxreturns/explain-ct";
import { lineExplain, type Ctx } from "../../src/taxreturns/explain-vat";
import { vatLines } from "../../src/taxreturns/lines";
import {
  ctPeriodOf,
  keyOf,
  signOf,
  stageOf,
  vatPeriodOf,
} from "../../src/taxreturns/model";
import { provisionOf } from "../../src/taxreturns/provision";
import type { TaxAction } from "../../src/taxreturns/state";
import { vatView } from "../../src/taxreturns/vat";
import { sayIn } from "../../src/taxreturns/words";

/**
 * VAT and corporate tax return preparation: the period comes from the
 * demo clock, the engine's figures and problems are shown as they are,
 * a person decides the input tax and copies the portal boxes, and the
 * chain is preparer, reviewer, General manager, the preparer never
 * signing their own. Nothing joins "Waiting for a decision".
 */
const d = buildDemoData();
const AS_OF = d.payCalendar().asOf;
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const fin = financeHolder(d);
const ON = `${AS_OF}T10:00:00+04:00`;

const asHr = (s: DemoState = INITIAL): DemoState => ({ ...s, role: "hr",
  meId: null, seatGrants: [] });
const asGm = (s: DemoState): DemoState => ({ ...s, role: "gm", meId: null,
  seatGrants: [] });
const asFin = (s: DemoState): DemoState => ({ ...s, role: "employee",
  meId: fin, seatGrants: ["finance_officer"] });
const asIt = (s: DemoState): DemoState => ({ ...s, role: "it", meId: null,
  seatGrants: [] });

type Bare = TaxAction extends infer A ? A extends TaxAction
  ? Omit<A, "asOf" | "by" | "on"> : never : never;
const act = (by: string, a: Bare): Action =>
  ({ ...a, asOf: AS_OF, by, on: ON }) as Action;
const go = (s: DemoState, by: string, a: Bare): DemoState =>
  reduce(s, act(by, a));

const vat = (s: DemoState) => vatView(s.payables, s.taxReturns, AS_OF, s);

const SOURCES: Omit<Sources, "log"> = { today: AS_OF, mode: "B",
  run: "2026-10", runSigned: false, payLines: null, headcounts: new Map(),
  settlements: [], claims: [], recon: { loaded: false, signed: false,
    file: null } };

/** Posted manual journals, one per row, from the ledger's own log: HR
 * prepares each and the General manager signs it. Rows are
 * [date, debit account, credit account, amount in AED]. */
function posted(rows: [string, string, string, bigint][]): Journal[] {
  let s: LedgerSlice = LEDGER_INITIAL;
  for (const [date, debit, credit, aed] of rows) {
    const of = s.nextLedger;
    const amount = ledgerFils(aed * 100n);
    s = reduceLedger(s, { type: "ledger-log", event: { kind: "j-prepare",
      by: hr, on: AS_OF, date, memo: "Sample", reason: "Sample journal",
      lines: [{ account: debit, debit: amount, credit: ledgerFils(0n),
        note: "" }, { account: credit, debit: ledgerFils(0n),
        credit: amount, note: "" }] } });
    s = reduceLedger(s, { type: "ledger-log", event: { kind: "j-decide",
      of, verdict: "sign", note: "", by: gm, on: AS_OF } });
  }
  return buildLedger({ ...SOURCES, log: s.ledgerLog }).journals;
}

/** HR settles the VAT workings: claims both bills, no portal boxes. */
function settled(): DemoState {
  let s = asHr();
  for (const doc of vat(s).docs.filter((x) => x.direction === "purchase")) {
    s = go(s, hr, { type: "tax-claim", docId: doc.id, claim: "full" });
  }
  for (const box of ["2", "6", "7"] as const) {
    s = go(s, hr, { type: "tax-portal", box, entry: { kind: "none" } });
  }
  return s;
}

describe("the periods come from the demo clock", () => {
  it("picks the quarter that ended before the demo day", () => {
    expect(AS_OF).toBe("2026-10-27");
    expect(vatPeriodOf(AS_OF)).toEqual({ start: "2026-07-01",
      end: "2026-09-30" });
    expect(ctPeriodOf(AS_OF)).toEqual({ start: "2026-07-01",
      end: "2027-06-30" });
  });
});

describe("the VAT return", () => {
  it("starts incomplete and says why, never filling a gap", () => {
    const v = vat(INITIAL);
    expect(v.result.status).toBe("incomplete");
    expect(v.result.box14).toBeNull();
    const codes = v.result.problems.map((p) => `${p.code}:${p.box}`);
    expect(codes).toEqual(expect.arrayContaining(["INPUT_TAX_UNDECIDED:9",
      "FTA_BOX_NOT_ENTERED:2", "FTA_BOX_NOT_ENTERED:6",
      "FTA_BOX_NOT_ENTERED:7"]));
    expect(v.result.warnings.map((w) => w.code))
      .toContain("LAYOUT_FROM_2021_GUIDE");
    expect(v.result.notComputed.length).toBeGreaterThan(0);
    expect(v.due.dueDate).toBe("2026-10-28");
  });

  it("is complete once a person decides and copies; boxes add up", () => {
    const v = vat(settled());
    const r = v.result;
    expect(r.status).toBe("complete");
    // Output VAT is the VAT on the Sales module's invoices of the
    // quarter, less their credit notes (G6): the documents on screen.
    const outVat = v.docs.filter((x) => x.direction === "sale")
      .reduce((n, x) => n + (x.credit ? -x.vat : x.vat), 0);
    expect(r.box12).toBe(BigInt(outVat));
    expect(r.box12).toBe(250_000n);
    expect(r.box13).toBe(25_000n);
    expect(r.box14).toBe(225_000n);
    expect(r.box14).toBe(r.box12! - r.box13!);
    // Boxes 2, 6 and 7 are as entered, never computed.
    expect(r.boxes["2"]).toEqual({ amount: 0n, vat: 0n, adjustment: null });
  });

  it("explains every row with its rules, sources and statuses", () => {
    const say = sayIn("en");
    const c: Ctx = { say, lang: "en", who: (id) => id, day: (x) => x,
      period: "Q3" };
    for (const s of [INITIAL, settled()]) {
      const v = vat(s);
      for (const l of vatLines(v)) {
        const ex = lineExplain(v, l, c);
        expect(contractProblems(ex), l.id).toEqual([]);
      }
    }
    const v = vat(settled());
    const box1 = vatLines(v).find((l) => l.box === "1")!;
    const ex = lineExplain(v, box1, c);
    expect(ex.rules.map((r) => r.status)).toContain("secondary");
    expect(ex.rules[0]!.citation).toMatch(/Returns User Guide/);
  });
});

describe("the corporate tax workings", () => {
  it("works profit to tax to date, from the register and the ledger", () => {
    const j = posted([["2026-10-05", "1010", "4010", 1_200_000n],
      ["2026-10-12", "6670", "1010", 200_000n]]);
    const v = ctView(j, INITIAL.taxReturns, AS_OF);
    expect(v.period.start).toBe("2026-07-01");
    // Profit is the ledger's income less its expenses: AED 1,000,000.
    expect(v.incomeTotal).toBe(120_000_000n);
    expect(v.expenseTotal).toBe(20_000_000n);
    expect(v.profit).toBe(v.incomeTotal - v.expenseTotal);
    expect(v.profit).toBe(100_000_000n);
    expect(v.result.taxableIncome).toBe(v.profit);
    expect(v.result.zeroBandPortion).toBe(37_500_000n);
    // The engine's months, clamped from the period end's day.
    expect(v.result.dueDate).toBe("2028-03-30");
    expect(v.result.sbr.status).toBe("not-elected");
    expect(v.result.notComputed.length).toBeGreaterThan(0);
    const say = sayIn("ar");
    const c: Ctx = { say, lang: "ar", who: (id) => id, day: (x) => x,
      period: "Y1" };
    for (const l of ctLines(v, c, provisionOf(v, [], [], "B"))) {
      expect(contractProblems(l.ex), l.id).toEqual([]);
    }
  });

  it("small business relief: revenue over the threshold, said plainly", () => {
    const j = posted([["2026-10-05", "1010", "4010", 3_200_000n]]);
    let s = asHr();
    s = go(s, hr, { type: "tax-sbr", sbr: { elected: true,
      priorWithin: true, freeZoneOrMne: false } });
    const v = ctView(j, s.taxReturns, AS_OF);
    expect(v.result.sbr.status).toBe("condition-not-met");
    expect(v.result.sbr.reasons).toContain("REVENUE_OVER_THRESHOLD");
    // The relief does not apply above the threshold, so its unsourced end
    // date does not block the return: the gate is ready at this revenue.
    expect(ctReadyFor(s.taxReturns, AS_OF, v.revenue)).toBe(true);
    const stepped = go(s, hr, { type: "tax-step", ret: "ct",
      revenue: Number(v.revenue) });
    expect(signOf(stepped.taxReturns, v.key).signs[0]).not.toBeNull();
  });

  it("small business relief: under the threshold with prior periods open",
    () => {
      const j = posted([["2026-10-05", "1010", "4010", 1_000_000n]]);
      let s = asHr();
      s = go(s, hr, { type: "tax-sbr", sbr: { elected: true,
        priorWithin: null, freeZoneOrMne: false } });
      const v = ctView(j, s.taxReturns, AS_OF);
      expect(v.result.sbr.status).toBe("not-assessed");
      expect(ctReadyFor(s.taxReturns, AS_OF, v.revenue)).toBe(false);
      const refused = go(s, hr, { type: "tax-step", ret: "ct",
        revenue: Number(v.revenue) });
      expect(signOf(refused.taxReturns, v.key).signs[0]).toBeNull();
    });

  it("a corporate tax step without the ledger's revenue is refused", () => {
    const s = go(asHr(), hr, { type: "tax-step", ret: "ct" });
    expect(signOf(s.taxReturns, keyOf("ct", ctPeriodOf(AS_OF).start))
      .signs[0]).toBeNull();
  });

  it("adds and removes an adjustment, only while it is open", () => {
    const j = posted([["2026-10-05", "1010", "4010", 1_000_000n]]);
    let s = go(asHr(), hr, { type: "tax-adj-add",
      label: "Traffic fines, not deductible",
      note: "Fines paid on the fleet in the quarter",
      source: "Traffic fines statement", amount: 150_000,
      effect: "add" });
    const v = ctView(j, s.taxReturns, AS_OF);
    expect(v.result.taxableIncome).toBe(v.profit + 150_000n);
    s = go(s, hr, { type: "tax-adj-remove", id: v.adjs[0]!.id });
    expect(ctView(j, s.taxReturns, AS_OF).adjs).toEqual([]);
  });
});

describe("the sign-off chain", () => {
  it("preparer, reviewer, General manager; never one's own", () => {
    let s = settled();
    // The General manager does not prepare.
    expect(go(asGm(s), gm, { type: "tax-step", ret: "vat" }).taxReturns)
      .toBe(s.taxReturns);
    s = go(s, hr, { type: "tax-step", ret: "vat" });
    const key = vat(s).key;
    expect(stageOf(signOf(s.taxReturns, key))).toBe("prepared");
    // Locked: the preparer cannot change the workings now.
    const before = s.taxReturns;
    s = go(s, hr, { type: "tax-portal", box: "2", entry: { kind:
      "not-entered" } });
    expect(s.taxReturns).toBe(before);
    // The preparer cannot review their own.
    expect(go(s, hr, { type: "tax-step", ret: "vat" }).taxReturns)
      .toBe(s.taxReturns);
    // The General manager cannot skip the review.
    expect(go(asGm(s), gm, { type: "tax-step", ret: "vat" }).taxReturns)
      .toBe(s.taxReturns);
    s = go(asFin(s), fin, { type: "tax-step", ret: "vat" });
    expect(stageOf(signOf(s.taxReturns, key))).toBe("reviewed");
    s = go(asGm(s), gm, { type: "tax-step", ret: "vat" });
    expect(stageOf(signOf(s.taxReturns, key))).toBe("signed-off");
    // Only the person who took the latest step takes it back.
    expect(go(asFin(s), fin, { type: "tax-undo", ret: "vat" }).taxReturns)
      .toBe(s.taxReturns);
    s = go(s, gm, { type: "tax-undo", ret: "vat" });
    expect(stageOf(signOf(s.taxReturns, key))).toBe("reviewed");
  });

  it("an incomplete return cannot be sent; a decline sends it back", () => {
    const s0 = asHr();
    expect(go(s0, hr, { type: "tax-step", ret: "vat" }).taxReturns)
      .toBe(s0.taxReturns);
    let s = go(settled(), hr, { type: "tax-step", ret: "vat" });
    s = go(asFin(s), fin, { type: "tax-decline", ret: "vat",
      reason: "Check the Dubai credit note" });
    const r = signOf(s.taxReturns, vat(s).key);
    expect(stageOf(r)).toBe("working");
    expect(r.declined?.reason).toBe("Check the Dubai credit note");
  });

  it("the IT manager changes nothing", () => {
    const s = asIt(INITIAL);
    expect(go(s, hr, { type: "tax-sbr", sbr: { elected: true,
      priorWithin: null, freeZoneOrMne: null } }).taxReturns)
      .toBe(s.taxReturns);
  });

  it("never joins Waiting for a decision", () => {
    let s = settled();
    expect(waitingRows(d, s).total).toBe(4);
    s = go(s, hr, { type: "tax-step", ret: "vat" });
    s = go(asFin(s), fin, { type: "tax-step", ret: "vat" });
    expect(waitingRows(d, asHr(s)).total).toBe(4);
    expect(waitingRows(d, asGm(s)).total)
      .toBe(waitingRows(d, asGm(INITIAL)).total);
  });
});

describe("the audit trail", () => {
  it("writes a line for every action, with no amount", () => {
    let s = asHr();
    const doc = vat(s).docs.find((x) => x.direction === "purchase")!;
    const steps: [string, Bare][] = [
      [hr, { type: "tax-claim", docId: doc.id, claim: "full" }],
      [hr, { type: "tax-portal", box: "2", entry: { kind: "entered",
        amount: 120_000, vat: 6_000 } }],
      [hr, { type: "tax-adj-add", label: "Fines",
        note: "Fines on the fleet", source: "Traffic statement",
        amount: 5_000, effect: "add" }],
      [hr, { type: "tax-sbr", sbr: { elected: true, priorWithin: null,
        freeZoneOrMne: null } }],
      [hr, { type: "tax-pdf", ret: "ct", lang: "ar" }],
    ];
    for (const [by, a] of steps) {
      const line = auditFor(act(by, a), s, d);
      expect(line, a.type).not.toBeNull();
      expect(line!.summary).not.toMatch(/AED|\d{1,3},\d{3}|1200|6000/);
      expect(line!.summary).not.toMatch(/approved|accepted|filed with/i);
      s = go(s, by, a);
    }
  });
});
