import { describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain/types";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { waitingRows } from "../../src/home/waiting";
import { financeHolder } from "../../src/payrun/flow/view";
import { booksJournalsOf } from "../../src/ledger/income";
import { ctReadyFor, ctView, ledgerIncomeIn } from "../../src/taxreturns/ct";
import { ctLines } from "../../src/taxreturns/explain-ct";
import { lineExplain, type Ctx } from "../../src/taxreturns/explain-vat";
import { vatLines } from "../../src/taxreturns/lines";
import {
  ctPeriodOf,
  signOf,
  stageOf,
  vatPeriodOf,
} from "../../src/taxreturns/model";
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

const vat = (s: DemoState) => vatView(s.payables, s.taxReturns, AS_OF, s,
  booksJournalsOf(s, AS_OF));
/** The ledger's income for the corporate tax period, to date. */
const incomeOf = (s: DemoState) => ledgerIncomeIn(booksJournalsOf(s,
  AS_OF), "2026-07-01", AS_OF);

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
    // s3: the ledger's 2310 for the quarter, which the documents match.
    expect(r.box12).toBe(27_722_000n);
    expect(v.output).toEqual({ ledger: 27_722_000n, documents: 27_722_000n,
      agrees: true });
    expect(r.box13).toBe(25_000n);
    expect(r.box14).toBe(27_697_000n);
    expect(r.box14).toBe(r.box12! - r.box13!);
    // Boxes 2, 6 and 7 are as entered, never computed.
    expect(r.boxes["2"]).toEqual({ amount: 0n, vat: 0n, adjustment: null });
  });

  it("box 12 is the ledger's output VAT, and the documents agree (s3)", () => {
    const v = vat(settled());
    const say = sayIn("en");
    const c: Ctx = { say, lang: "en", who: (id) => id, day: (x) => x,
      period: "Q3" };
    const box12 = vatLines(v).find((l) => l.box === "12")!;
    const ex = lineExplain(v, box12, c);
    const ledgerInput = ex.inputs.find((x) => x.label ===
      say("in.output2310"));
    expect(ledgerInput).toBeDefined();
    expect(ledgerInput!.value).toMatchObject({ kind: "money",
      fils: 27_722_000n });
    expect(v.output).toEqual({ ledger: 27_722_000n, documents: 27_722_000n,
      agrees: true });
    expect(v.result.box12).toBe(v.output.ledger);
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
  it("works profit to tax to date, from the ledger alone", () => {
    const v = ctView(booksJournalsOf(INITIAL, AS_OF), INITIAL.taxReturns,
      AS_OF);
    expect(v.period.start).toBe("2026-07-01");
    // Income 10,340,200.00 (the register's 10,287,200.00 and 4010's
    // 53,000.00) less expenses 23,540.00: 10,316,660.00, counted once.
    expect(v.sales).toBe(1_028_720_000n);
    expect(v.incomeTotal).toBe(1_034_020_000n);
    expect(v.profit).toBe(1_031_666_000n);
    expect(v.result.taxableIncome).toBe(1_031_666_000n);
    expect(v.result.zeroBandPortion).toBe(37_500_000n);
    // The engine's months, clamped from the period end's day.
    expect(v.result.dueDate).toBe("2028-03-30");
    expect(v.result.sbr.status).toBe("not-elected");
    expect(v.result.notComputed.length).toBeGreaterThan(0);
    const say = sayIn("ar");
    const c: Ctx = { say, lang: "ar", who: (id) => id, day: (x) => x,
      period: "Y1" };
    for (const l of ctLines(v, c)) {
      expect(contractProblems(l.ex), l.id).toEqual([]);
    }
  });

  it("small business relief: revenue over the threshold, said plainly", () => {
    let s = asHr();
    s = go(s, hr, { type: "tax-sbr", sbr: { elected: true,
      priorWithin: true, freeZoneOrMne: false } });
    const v = ctView(booksJournalsOf(s, AS_OF), s.taxReturns, AS_OF);
    expect(v.result.sbr.status).toBe("condition-not-met");
    expect(v.result.sbr.reasons).toContain("REVENUE_OVER_THRESHOLD");
    expect(ctReadyFor(s.taxReturns, AS_OF, incomeOf(s))).toBe(true);
  });

  it("adds and removes an adjustment, only while it is open", () => {
    let s = go(asHr(), hr, { type: "tax-adj-add",
      label: "Traffic fines, not deductible", amount: 150_000,
      effect: "add" });
    const v = ctView(booksJournalsOf(s, AS_OF), s.taxReturns, AS_OF);
    expect(v.result.taxableIncome).toBe(v.profit + 150_000n);
    s = go(s, hr, { type: "tax-adj-remove", id: v.adjs[0]!.id });
    expect(ctView(booksJournalsOf(s, AS_OF), s.taxReturns, AS_OF).adjs)
      .toEqual([]);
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
      [hr, { type: "tax-adj-add", label: "Fines", amount: 5_000,
        effect: "add" }],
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
