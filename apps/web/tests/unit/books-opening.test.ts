// @vitest-environment node
import {
  statementsBalance,
  statementsIncome,
  statementsPeriodOf,
} from "@payroll/engine";
import { booksJournalsOf } from "../../src/ledger/income";
import { isRegisterJournal } from "../../src/ledger/register";
import { describe, expect, it } from "vitest";
import { assetsOpening } from "../../src/assets/postings";
import { totalsOf as assetTotals } from "../../src/assets/totals";
import { world as assetWorld } from "../../src/assets/world";
import { runIntegrity } from "../../src/books/integrity/model";
import { journalsIn } from "../../src/books/statements/data";
import { actualsOf } from "../../src/budgets/actuals";
import { costCentres } from "../../src/budgets/chart";
import { missingCount, noteMissing } from "../../src/budgets/missing";
import { askedLines, figOfMany, linesOf, neededKeys, type Line }
  from "../../src/budgets/report";
import { inboxNotes, inboxTasks } from "../../src/home/inbox/model";
import { inForce, world as budWorld } from "../../src/budgets/world";
import { waitingCount } from "../../src/demo/approvals";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { runApprovalId } from "../../src/demo/derive";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { ALL_AREAS } from "../../src/nav/areas";
import { factsOf, OPENING_EQUITY } from "../../src/ledger/accounts";
import {
  buildLedger,
  sumsOf,
  trialOf,
  type Journal,
  type Ledger,
} from "../../src/ledger/derive";
import { openingPostings } from "../../src/ledger/books";
import { sourcesOf } from "../../src/ledger/sources";
import { billTotal } from "../../src/payables/bills";
import { world as payWorld } from "../../src/payables/world";
import { agedRows, agedTotals } from "../../src/sales/aging";
import { salesOpening } from "../../src/sales/postings";
import { world as salesWorld } from "../../src/sales/world";
import { stockOpening } from "../../src/stock/postings";
import { bookTie } from "../../src/stock/tie";
import { world as stockWorld } from "../../src/stock/world";
import type { TaxAction } from "../../src/taxreturns/state";
import { saleDocs, vatView } from "../../src/taxreturns/vat";
import { vatPeriodOf } from "../../src/taxreturns/model";

/**
 * G2, G5, G6 (owner order: no finance screen reads empty or fails to
 * tie). The demo opening journals bring the sample company's seeded
 * sales, supplier bills, stock and fixed assets into the books, so one
 * trial balance, income statement and balance sheet carry real figures
 * before and after the pay run's sign-off, and every sub-ledger screen
 * agrees with its control account to the fil. Every figure below is
 * worked out by the modules' own functions; the literals are the
 * figures the screens show, so a drift fails here.
 */
const src = buildDemoSource();
const x = buildExtrasSource();
const pay = buildPayView();
const d = src.at({});
const AS_OF = d.payCalendar().asOf;
const hr = personFor(d, "hr");
const as = (role: Role, s: DemoState = INITIAL): DemoState =>
  ({ ...s, role });
const ledgerOf = (s: DemoState): Ledger =>
  buildLedger(sourcesOf(src.at(s.ibans), s, x, pay));
const sign: Action = { type: "decide", id: runApprovalId(d)!,
  verdict: "approve" };
const signed = reduce(as("hr"), sign);
const bal = (js: readonly Journal[], code: string): bigint =>
  js.reduce((n, j) => n + j.lines.filter((l) => l.account === code)
    .reduce((m, l) => m + l.debit - l.credit, 0n), 0n);
const moved = (js: readonly Journal[], code: string, from: string,
  to: string): bigint => bal(js.filter((j) => j.postingDate >= from &&
  j.postingDate <= to), code);

const before = ledgerOf(as("hr"));
const after = ledgerOf(signed);
const MODE = sourcesOf(d, INITIAL, x, pay).mode;

describe("the books before the pay run is signed off", () => {
  it("hold the demo opening journals and the register: no payroll journal",
    () => {
    expect(before.journals.length).toBe(36);
    const open = before.journals.filter((j) => j.source === "opening");
    expect(open.length).toBe(19);
    expect(open.every((j) => j.series === "OB" &&
      j.id.startsWith("open:"))).toBe(true);
    expect(open.map((j) => j.number)).toEqual(
      open.map((_, i) => `OB-${String(i + 1).padStart(4, "0")}`));
    const reg = before.journals.filter((j) => isRegisterJournal(j.id));
    expect(reg.length).toBe(17);
    expect(reg.every((j) => j.series === "SI" && j.source === "sales"))
      .toBe(true);
    expect(before.journals.some((j) => j.source === "pay-run")).toBe(false);
    expect(before.exceptions).toEqual([]);
  });

  it("the trial balance is not empty and balances", () => {
    const tb = trialOf(before.journals, MODE, true);
    expect(tb.rows.length).toBeGreaterThan(10);
    expect(tb.balanced).toBe(true);
    expect(tb.totals.debit).toBe(tb.totals.credit);
    expect(tb.totals.debit).toBeGreaterThan(0n);
  });

  it("each journal is balanced, dated as history, and on the chart", () => {
    for (const j of before.journals) {
      const dr = j.lines.reduce((n, l) => n + l.debit, 0n);
      const cr = j.lines.reduce((n, l) => n + l.credit, 0n);
      expect(dr, j.id).toBe(cr);
      expect(j.postingDate <= AS_OF, j.id).toBe(true);
      expect(j.originalPeriod, j.id).toBeNull();
    }
    expect(runIntegrity(before.journals, [], MODE).checks
      .every((c) => c.pass)).toBe(true);
  });
});

describe("each sub-ledger equals its control account, to the fil", () => {
  const js = before.journals;

  it("aged receivables equal 1310 (AED 32,375.00)", () => {
    const w = salesWorld(INITIAL.sales);
    const t = agedTotals(agedRows(w, AS_OF)).total;
    expect(t).toBe(3_237_500);
    // The register's 10,655,560.00 (gross, credit note off) is unpaid
    // and has no customer ledger, so it sits in 1310 beside the aged
    // invoices: 1310 is 10,687,935.00 (s3, decision D3).
    expect(bal(js, "1310")).toBe(BigInt(t) + 1_065_556_000n);
    expect(bal(js, "1310")).toBe(1_068_793_500n);
  });

  it("the bills booked and not paid equal 2010 (AED 17,325.00)", () => {
    const w = payWorld(INITIAL.payables);
    const booked = w.bills.filter((b) => b.state === "booked")
      .reduce((n, b) => n + billTotal(b), 0);
    expect(booked).toBe(1_732_500);
    expect(-bal(js, "2010")).toBe(BigInt(booked));
    // The paid proposal cleared through 1090 to the statement.
    expect(bal(js, "1090")).toBe(0n);
  });

  it("the stock valuation equals 1320 (AED 12,120.00)", () => {
    const tie = bookTie(stockWorld(INITIAL.stock), AS_OF,
      Number(bal(js, "1320")));
    expect(tie.total).toBe(1_212_000);
    expect(tie.inBooks).toBe(tie.total);
    expect(tie.agrees).toBe(true);
  });

  it("the asset register equals 1210 to 1235 (NBV AED 98,949.13)", () => {
    const t = assetTotals(assetWorld(INITIAL.assets)).all;
    expect(t.cost).toBe(14_285_500);
    expect(t.nbv).toBe(9_894_913);
    const cost = ["1210", "1220", "1230"].reduce((n, c) => n + bal(js, c),
      0n);
    const acc = ["1215", "1225", "1235"].reduce((n, c) => n + bal(js, c),
      0n);
    expect(cost).toBe(BigInt(t.cost));
    expect(-acc).toBe(BigInt(t.acc));
    expect(cost + acc).toBe(BigInt(t.nbv));
  });

  it("opening balances (equity) are the stock and the assets' NBV", () => {
    expect(-bal(js, OPENING_EQUITY)).toBe(1_212_000n + 9_894_913n);
  });
});

describe("income statement and balance sheet", () => {
  const facts = factsOf(MODE);
  const period = statementsPeriodOf(AS_OF);

  for (const [name, l] of [["before", before], ["after", after]] as const) {
    it(`balance: assets = liabilities + equity + result (${name})`, () => {
      const b = statementsBalance(journalsIn(l.journals), facts, period,
        false);
      expect(b.assets.total).toBeGreaterThan(0n);
      expect(b.equity.total).toBe(1_212_000n + 9_894_913n);
      expect(b.assets.total).toBe(b.liabilitiesAndEquity);
      expect(b.liabilitiesAndEquity).toBe(b.liabilities.total +
        b.equity.total + b.resultToDate);
    });
  }

  it("the result to date is the income less the expenses", () => {
    const js = journalsIn(before.journals);
    const months = ["2026-07", "2026-08", "2026-09", "2026-10"];
    const result = months.reduce((n, m) =>
      n + statementsIncome(js, facts, m, false).result, 0n);
    expect(statementsBalance(js, facts, period, false).resultToDate)
      .toBe(result);
    // Sales 53,000.00 and the register's fee income 10,287,200.00, less
    // the supplier costs booked (21,500.00) and the goods received not
    // billed (2,040.00): 10,316,660.00.
    expect(result).toBe(5_300_000n + 1_028_720_000n - 2_150_000n -
      204_000n);
    expect(result).toBe(1_031_666_000n);
  });
});

describe("after the pay run is signed off", () => {
  it("adds PR-0001 unchanged; the trial balance still balances", () => {
    const pr = after.journals.filter((j) => j.source === "pay-run");
    expect(pr.map((j) => [j.number, j.total])).toEqual([
      ["PR-0001", 93_868_094n]]);
    expect(after.journals.length).toBe(before.journals.length + 1);
    const open = after.journals.filter((j) => j.source !== "pay-run");
    expect(open).toEqual(before.journals);
    expect(trialOf(after.journals, MODE, true).balanced).toBe(true);
    expect(runIntegrity(after.journals, [], MODE).checks
      .every((c) => c.pass)).toBe(true);
  });

  it("taking the sign-off back leaves the opening, posted once", () => {
    const back = ledgerOf(as("hr", { ...signed, decided: {} }));
    expect(back.journals).toEqual(before.journals);
    // The purchase accrual among them, once and unchanged (2,040.00).
    const grni = back.journals.filter((j) =>
      j.id === "open:purchase:grni:po-s2");
    expect(grni.map((j) => j.total)).toEqual([204_000n]);
    // A rebuild gives the same ids, never a second copy.
    const again = ledgerOf(signed);
    expect(again.journals.map((j) => j.id)).toEqual(
      after.journals.map((j) => j.id));
    expect(new Set(again.journals.map((j) => j.id)).size)
      .toBe(again.journals.length);
  });

  it("keeps every headline figure and HR's count", () => {
    const h = d.headline();
    expect(String(h.netTotalFils)).toBe("93373094");
    expect(String(h.grossTotalFils)).toBe("93868094");
    expect(String(h.sifTotalFils)).toBe("90843094");
    expect(String(h.heldNetFils)).toBe("2530000");
    expect(waitingCount(d, as("hr"))).toBe(4);
  });
});

describe("the opening is seeded history", () => {
  it("is never reversed by hand: a reversal of it posts nothing", () => {
    const src0 = sourcesOf(d, as("hr"), x, pay);
    const l = buildLedger({ ...src0, log: [{ kind: "reverse", seq: 1,
      of: "open:sales:inv:inv-s2", reason: "Try", by: hr, on: AS_OF }] });
    expect(l.journals).toEqual(before.journals);
  });
});

describe("the opening is the complement of the live journals", () => {
  it("a seeded invoice touched by a receipt posts once, live", () => {
    const s = as("hr", { ...INITIAL, sales: { ...INITIAL.sales,
      receipts: [{ id: "rcpt-x", ref: "RC-0099", date: AS_OF,
        method: "transfer", reference: "T-1", allocs: [{
          invoiceId: "inv-s2", amount: 100_000 }], by: hr, on: AS_OF }] } });
    const l = ledgerOf(s);
    const ids = l.journals.map((j) => j.id);
    expect(ids).toContain("auto:sales:inv:inv-s2");
    expect(ids).not.toContain("open:sales:inv:inv-s2");
    expect(bal(l.journals, "1310")).toBe(1_068_793_500n - 100_000n);
    expect(trialOf(l.journals, MODE, true).balanced).toBe(true);
  });

  it("every part has stable ids and states its own lines", () => {
    const all = openingPostings(INITIAL, MODE);
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
    expect(all.map((p) => p.part)).toEqual([
      ...salesOpening(INITIAL.sales, MODE).map(() => "sales"),
      "supplier", "supplier", "supplier", "supplier", "supplier",
      "supplier", ...stockOpening(INITIAL, MODE).map(() => "stock"),
      ...assetsOpening(INITIAL, MODE).map(() => "assets"), "purchase"]);
  });
});

type Bare = TaxAction extends infer A ? A extends TaxAction
  ? Omit<A, "asOf" | "by" | "on"> : never : never;
const taxGo = (s: DemoState, a: Bare): DemoState => reduce(s, { ...a,
  asOf: AS_OF, by: hr, on: `${AS_OF}T10:00:00+04:00` } as Action);

describe("the VAT return ties to the invoices and the books (G6)", () => {
  const period = vatPeriodOf(AS_OF);
  const js = before.journals;
  let s = as("hr");
  for (const doc of vatView(s.payables, s.taxReturns, AS_OF, s,
    booksJournalsOf(s, AS_OF)).docs
    .filter((y) => y.direction === "purchase")) {
    s = taxGo(s, { type: "tax-claim", docId: doc.id, claim: "full" });
  }
  for (const box of ["2", "6", "7"] as const) {
    s = taxGo(s, { type: "tax-portal", box, entry: { kind: "none" } });
  }
  const v = vatView(s.payables, s.taxReturns, AS_OF, s,
    booksJournalsOf(s, AS_OF));

  it("Box 1 is the standard-rated net of the invoices on screen", () => {
    const w = salesWorld(s.sales);
    const inPeriod = (dt: string) => dt >= period.start &&
      dt <= period.end;
    const sr = w.invoices.filter((i) => i.state === "issued")
      .reduce((n, i) => {
        const net = i.lines.filter((l) => l.taxCode === "SR")
          .reduce((m, l) => m + l.qty * l.unitPrice, 0);
        return n + (inPeriod(i.date) ? net : 0) -
          (i.void !== null && inPeriod(i.void.date) ? net : 0);
      }, 0);
    expect(sr).toBe(5_000_000);
    // s3: the sales register's July to September rows are sales too
    // (AZ 435,420,000.00; DU 114,020,000.00 after the August credit
    // note; export 36,000,000.00 zero-rated), beside the invoices.
    const box1 = Object.values(v.result.box1);
    const net = box1.reduce((n, b) => n + (b.amount ?? 0n), 0n);
    const vat = box1.reduce((n, b) => n + (b.vat ?? 0n), 0n);
    expect(net).toBe(554_440_000n);
    expect(v.result.box1.AZ.amount).toBe(440_420_000n);
    expect(v.result.box1.DU.amount).toBe(114_020_000n);
    expect(vat).toBe(27_722_000n);
    // Zero-rated (Box 4): the advisory work for a client abroad, and
    // the register's export rows.
    expect(v.result.boxes["4"].amount).toBe(36_300_000n);
    expect(saleDocs(s, period).length).toBeGreaterThan(0);
  });

  it("output VAT equals 2310 for the period; input VAT 1415", () => {
    expect(v.result.status).toBe("complete");
    expect(v.output.agrees).toBe(true);
    expect(-moved(js, "2310", period.start, period.end))
      .toBe(v.result.box12);
    // Output VAT: 250,000 fils from the invoices and 27,472,000 fils
    // from the register's July to September rows (credit note off).
    expect(v.result.box12).toBe(27_722_000n);
    expect(moved(js, "1415", period.start, period.end))
      .toBe(v.result.box13);
    expect(v.result.box13).toBe(25_000n);
    expect(v.result.box14).toBe(27_697_000n);
  });
});

describe("budget against actual reads plausibly (G5)", () => {
  const centres = new Set(costCentres(d).map((c) => c.key));
  const v = inForce(budWorld(INITIAL.budgets), 2026)!;
  const lines = (l: Ledger): Line[] => linesOf(v.cells, actualsOf(
    l.journals, 2026, centres), true);
  const month = 9;
  const fig = (ls: Line[], key: string) => {
    const l = ls.find((y) => `${y.cc}|${y.account}` === key)!;
    return figOfMany([l], l.income, month);
  };

  it("before sign-off: mixed favourable and adverse company lines", () => {
    const ls = lines(before);
    // The register's July to October fee income is now in 4010, so the
    // YTD window runs from July: budget 68,000.00 (four months), actual
    // 10,340,200.00 (was 53,000.00 and a 51,000.00 budget, s3 doc).
    expect(fig(ls, "Company|4010")).toMatchObject({ budgetYtd: 6_800_000,
      actualYtd: 1_034_020_000, varYtd: 1_027_220_000,
      reading: "favourable" });
    // Sep's bill and Oct's goods received not billed (PO-0002).
    expect(fig(ls, "Company|6110")).toMatchObject({ budgetYtd: 560_000,
      actualYtd: 524_000, varYtd: 36_000, reading: "favourable" });
    expect(fig(ls, "Company|6210")).toMatchObject({ varYtd: -40_000,
      reading: "adverse" });
    expect(fig(ls, "Company|5430")).toMatchObject({ varYtd: -50_000,
      reading: "adverse" });
    expect(fig(ls, "Company|6120")).toMatchObject({ budgetYtd: 1_150_000,
      varYtd: -50_000, reading: "adverse" });
  });

  it("a line with no actual yet reads 'none', never favourable", () => {
    const ls = lines(before);
    for (const k of ["Company|6130", "Company|5010",
      "Corporate banking|5010"]) {
      expect(fig(ls, k)).toMatchObject({ reading: "none", varYtd: 0,
        bpsYtd: null });
    }
    const ex = figOfMany(ls.filter((l) => !l.income), false, month);
    // Only the lines with actuals count: 360 - 400 - 500 - 500.
    expect(ex.varYtd).toBe(-104_000);
  });

  it("after sign-off: pay lines near their budgets, both ways", () => {
    const ls = lines(after);
    const pay = ["Corporate banking|5010", "Corporate banking|5020",
      "Credit and risk|5010", "Credit and risk|5020", "Operations|5010",
      "Retail and branches|5010", "Company|5010", "Company|5020"]
      .map((k) => fig(ls, k));
    expect(pay.some((f) => f.reading === "favourable")).toBe(true);
    expect(pay.some((f) => f.reading === "adverse")).toBe(true);
    for (const f of pay) {
      expect(Math.abs(f.bpsYtd ?? 0)).toBeLessThan(1_000);
    }
    expect(fig(ls, "Executive office|6610").reading).toBe("none");
  });
});

describe("opening Budget against actual moves no Home count", () => {
  const centres = new Set(costCentres(d).map((c) => c.key));
  const v = inForce(budWorld(INITIAL.budgets), 2026)!;
  const ROLES: Role[] = ["hr", "gm", "it", "manager", "employee"];
  const counts = (role: Role) => {
    const s = as(role);
    return { tasks: inboxTasks(d, s).filter((t) => t.status === "open")
      .length, notes: inboxNotes(d, s).length,
    waiting: waitingCount(d, s),
    areas: ALL_AREAS.map((a) => a.count?.({ data: d, state: s }) ?? null) };
  };

  it("only the register's fee income asks for a reason; no other line",
    () => {
    const before0 = Object.fromEntries(ROLES.map((r) => [r, counts(r)]));
    expect(before0["gm"]!.tasks).toBe(9);
    expect(before0["hr"]!.waiting).toBe(4);
    for (const payOk of [true, false]) {
      // What the page works out when it is opened (useReport).
      const needing = neededKeys(askedLines(v.cells, before.journals, 2026,
        centres, payOk), 9, INITIAL.budgets.settings);
      // 4010 is 1,027,220,000 over its budget: over the threshold, so
      // the budget asks one reason for it. The seeded lines ask none.
      expect(needing).toEqual(["Company|4010"]);
      noteMissing(INITIAL.budgets, "2026-10", payOk, needing);
      expect(missingCount(INITIAL.budgets, "2026-10", payOk)).toBe(1);
    }
    for (const r of ROLES) expect(counts(r), r).toEqual(before0[r]);
    // The variances still show: the seeded lines are over the threshold.
    const shown = linesOf(v.cells, actualsOf(before.journals, 2026,
      centres), true);
    expect(neededKeys(shown, 9, INITIAL.budgets.settings).length)
      .toBeGreaterThan(0);
  });
});

describe("who sees it", () => {
  it("IT has no finance page: every amount stays out of its reach", () => {
    const re = /^(ledger|books|budgets|taxreturns|sales|stock|assets)\./;
    const fin = ALL_AREAS.filter((a) => re.test(a.id));
    expect(fin.length).toBeGreaterThan(10);
    for (const a of fin) {
      expect(a.noIt === true || !(a.roles ?? []).includes("it"), a.id)
        .toBe(true);
    }
  });

  it("the opening carries no pay account and no department", () => {
    for (const j of before.journals) {
      for (const l of j.lines) {
        expect(/^5[0-2]|^11[13]0|^21|^22/.test(l.account), j.id)
          .toBe(false);
        expect(l.department).toBeNull();
      }
    }
    // Masked or not, the opening's sums are the same (no pay line).
    expect(sumsOf(before.journals).length).toBeGreaterThan(10);
  });
});
