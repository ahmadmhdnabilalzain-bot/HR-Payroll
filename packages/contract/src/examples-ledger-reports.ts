const ENT = "7b1e0f84-0000-4000-8000-000000000a02";
const JOURNAL = "7b1e0f84-0000-4000-8000-000000000a01";
const OPS = "7b1e0f84-0000-4000-8000-000000000d01";
const SALES = "7b1e0f84-0000-4000-8000-000000000d02";
const HASH = "a".repeat(64);

const snapshot = { chainSeq: 1, headHash: HASH,
  readAt: "2026-10-31T08:00:00.000Z" };
const scope = { entityId: ENT, mode: "sub-ledger", snapshot };

/**
 * The headline pay run (gross 938,680.94, net 933,730.94) as the
 * reports read it for a holder of view-pay-cost: 5010 700,000.00,
 * 5020 200,000.00 and 5030 38,680.94 against 2110 908,430.94, 2115
 * 25,300.00 and 2150 4,950.00. A reader without the grant gets one
 * staff-cost row (code null) with null amounts, and null totals.
 */
const acc = (accountCode: string, name: string, nameAr: string,
  type: string) => ({ accountCode, name, nameAr, type,
  accountClass: "pay-confidential", masked: false });
const A5010 = acc("5010", "Salaries expense", "مصروف الرواتب", "expense");
const A5020 = acc("5020", "Housing and transport expense",
  "مصروف السكن والمواصلات", "expense");
const A5030 = acc("5030", "Other allowances expense",
  "مصروف البدلات الأخرى", "expense");
const A2110 = acc("2110", "Salaries payable", "الرواتب المستحقة",
  "liability");
const A2115 = acc("2115", "Net pay held", "صافي الأجر المحجوز", "liability");
const A2150 = acc("2150", "Other deductions payable",
  "الخصومات الأخرى المستحقة", "liability");

const dr = (a: object, v: string) => ({ ...a, opening: "0.00", debit: v,
  credit: "0.00", closing: v, wrongSide: false });
const cr = (a: object, v: string) => ({ ...a, opening: "0.00",
  debit: "0.00", credit: v, closing: `-${v}`, wrongSide: false });
const trial = { ...scope, from: null, to: "2026-10-31",
  rows: [dr(A5010, "700000.00"), dr(A5020, "200000.00"),
    dr(A5030, "38680.94"), cr(A2110, "908430.94"), cr(A2115, "25300.00"),
    cr(A2150, "4950.00")],
  totals: { opening: "0.00", debit: "938680.94", credit: "938680.94",
    closing: "0.00" }, balanced: true };

const line = (a: object, amount: string) => ({ ...a, amount,
  wrongSide: false });
const doc = { kind: "report", title: "Trial balance",
  titleAr: "ميزان المراجعة", subtitle: "Main entity, to 31 October 2026",
  meta: [["Ledger head", 1]], landscape: true, letterhead: true,
  sections: [{ table: { columns: ["Account", "Name", "Debit"],
    rows: [["5010", "Salaries expense", { amount: "700000.00" }]] } }] };

const glLine = (n: number, dept: string, v: string, balance: string) =>
  ({ journalId: JOURNAL, series: "PR", number: 1, lineNo: n,
    postingDate: "2026-10-31", sourceType: "pay-run", sourceId: "run-10",
    debit: v, credit: "0.00", balance, departmentId: dept,
    projectId: null, businessLine: null, taxCode: null, masked: false });

/** One valid example per slice D response schema. */
export const LEDGER_REPORT_EXAMPLES: Record<string, unknown> = {
  TrialBalance: trial,
  GeneralLedger: { ...scope, account: { code: "5010",
    name: "Salaries expense", nameAr: "مصروف الرواتب",
    type: "expense", accountClass: "pay-confidential" },
  from: null, to: "2026-10-31", opening: "0.00", closing: "700000.00",
  lines: [glLine(1, OPS, "600000.00", "600000.00"),
    glLine(2, SALES, "100000.00", "700000.00")], next: null },
  DimensionReport: { ...scope, dimension: "department", accountCode: null,
    from: null, to: "2026-10-31", rows: [
      { key: OPS, label: "Operations", debit: "800000.00",
        credit: "0.00", net: "800000.00", masked: false },
      { key: SALES, label: "Sales", debit: "138680.94", credit: "0.00",
        net: "138680.94", masked: false }],
  totals: { debit: "938680.94", credit: "0.00", net: "938680.94" } },
  ProfitAndLoss: { ...scope, from: null, to: "2026-10-31",
    income: { rows: [], total: "0.00" },
    expenses: { rows: [line(A5010, "700000.00"),
      line(A5020, "200000.00"), line(A5030, "38680.94")],
    total: "938680.94" }, result: "-938680.94" },
  BalanceSheet: { ...scope, asOf: "2026-10-31", basis: "ledger-position",
    assets: { rows: [], total: "0.00" },
    liabilities: { rows: [line(A2110, "908430.94"),
      line(A2115, "25300.00"), line(A2150, "4950.00")],
    total: "938680.94" },
    equity: { rows: [], total: "0.00" }, resultToDate: "-938680.94",
    liabilitiesAndEquity: "0.00", balanced: true },
  /** The pay run books no cash account: the view is empty and says so. */
  CashView: { ...scope, from: null, to: "2026-10-31", accounts: [],
    months: [], totals: { opening: "0.00", inflow: "0.00",
      outflow: "0.00", closing: "0.00" } },
  CloseChecklist: { ...scope, period: "2026-10", periodStatus: "open",
    items: [{ id: "unposted-events", status: "ok", count: 0,
      detail: null, blocks: false },
    { id: "statement-lines", status: "unavailable", count: null,
      detail: "The ledger holds no statement lines yet", blocks: false }],
    vat: { status: "not-applicable", lineCount: 0, undeterminedCount: 0,
      problems: [], unverified: [] } },
  ReportDocument: doc,
};
