const ENT = "7b1e0f84-0000-4000-8000-000000000a02";
const JOURNAL = "7b1e0f84-0000-4000-8000-000000000a01";
const DEPT = "7b1e0f84-0000-4000-8000-000000000d01";
const HASH = "a".repeat(64);

const snapshot = { chainSeq: 1, headHash: HASH,
  readAt: "2026-10-31T08:00:00.000Z" };
const scope = { entityId: ENT, mode: "sub-ledger", snapshot };
const label = { name: "Salaries expense", nameAr: "مصروف الرواتب",
  type: "expense", accountClass: "pay-confidential", masked: false };

/**
 * The headline pay run (gross 938,680.94, net 933,730.94) as
 * the reports read it for a holder of view-pay-cost. The staff-cost
 * row of a reader without the grant is the same row with null amounts.
 */
const salaries = { ...label, accountCode: "5010" };
const trial = { ...scope, from: null, to: "2026-10-31",
  rows: [{ ...salaries, opening: "0.00", debit: "938680.94",
    credit: "0.00", closing: "938680.94", wrongSide: false },
  { ...label, accountCode: "2110", name: "Salaries payable",
    nameAr: "الرواتب المستحقة", type: "liability", opening: "0.00",
    debit: "0.00", credit: "908430.94", closing: "-908430.94",
    wrongSide: false }],
  totals: { opening: "0.00", debit: "938680.94", credit: "938680.94",
    closing: "0.00" }, balanced: true };

const section = (total: string | null) => ({ rows: [{ ...salaries,
  amount: total, wrongSide: null }], total });
const doc = { kind: "report", title: "Trial balance",
  titleAr: "ميزان المراجعة", subtitle: "Main entity, to 31 October 2026",
  meta: [["Ledger head", "1"]], landscape: true, letterhead: true,
  sections: [{ table: { columns: ["Account", "Name", "Debit"],
    rows: [["5010", "Salaries expense", { amount: "938680.94" }]] } }] };

/** One valid example per slice D response schema. */
export const LEDGER_REPORT_EXAMPLES: Record<string, unknown> = {
  TrialBalance: trial,
  GeneralLedger: { ...scope, account: { code: "5010",
    name: "Salaries expense", nameAr: "مصروف الرواتب",
    type: "expense", accountClass: "pay-confidential" },
  from: null, to: "2026-10-31", opening: "0.00", closing: "938680.94",
  lines: [{ journalId: JOURNAL, series: "PR", number: 1, lineNo: 1,
    postingDate: "2026-10-31", sourceType: "pay-run", sourceId: "run-10",
    debit: "938680.94", credit: "0.00", balance: "938680.94",
    departmentId: DEPT, projectId: null, businessLine: null,
    taxCode: null, masked: false }], next: null },
  DimensionReport: { ...scope, dimension: "department", accountCode: null,
    from: null, to: "2026-10-31", rows: [
      { key: DEPT, label: "Operations", debit: "800000.00",
        credit: "0.00", net: "800000.00", masked: false },
      { key: null, label: null, debit: "138680.94", credit: "0.00",
        net: "138680.94", masked: false }],
  totals: { debit: "938680.94", credit: "0.00", net: "938680.94" } },
  ProfitAndLoss: { ...scope, from: null, to: "2026-10-31",
    income: { rows: [], total: "0.00" },
    expenses: section("938680.94"), result: "-938680.94" },
  BalanceSheet: { ...scope, asOf: "2026-10-31", basis: "ledger-position",
    assets: { rows: [], total: "0.00" },
    liabilities: { rows: [{ ...label, accountCode: "2110",
      type: "liability", amount: "908430.94", wrongSide: false }],
    total: "908430.94" },
    equity: { rows: [], total: "0.00" }, resultToDate: "-938680.94",
    liabilitiesAndEquity: "-30250.00", balanced: true },
  CashView: { ...scope, from: null, to: "2026-10-31",
    accounts: [{ ...label, accountCode: "1090", type: "asset",
      name: "Payments released, not yet cleared",
      accountClass: "clearing", opening: "0.00", inflow: "0.00",
      outflow: "933730.94", closing: "-933730.94" }],
    months: [{ period: "2026-10", inflow: "0.00", outflow: "933730.94",
      net: "-933730.94" }],
    totals: { opening: "0.00", inflow: "0.00", outflow: "933730.94",
      closing: "-933730.94" } },
  CloseChecklist: { ...scope, period: "2026-10", periodStatus: "open",
    items: [{ id: "unposted-events", status: "ok", count: 0,
      detail: null, blocks: false },
    { id: "statement-lines", status: "unavailable", count: null,
      detail: "The ledger holds no statement lines yet",
      blocks: false }],
    vat: { status: "not-applicable", lineCount: 0, undeterminedCount: 0,
      problems: [], unverified: [] } },
  ReportDocument: doc,
};
