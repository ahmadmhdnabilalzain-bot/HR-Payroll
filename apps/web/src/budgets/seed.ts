import { SALES } from "../taxreturns/sales-register";
import { keyOf, type Budget, type Row } from "./model";

/**
 * The company's budget before anyone acts in the demo: one budget for
 * 2026, signed off in January, so Budget against actual has content. It
 * is history from before the ledger's window and posts nothing. All
 * round numbers and fictional. The seed is code, not state, so the start
 * state stays plain data (it is saved and compared as JSON). The staff
 * ids are in the roster (demo/seats.ts).
 */
const MAKER = "emp-027";
const CHECKER = "emp-026";

/**
 * Cost centre (a department's English name), account, AED a month, and
 * for a one-off cost the month (1 to 12) it falls in. Pay is budgeted
 * where the ledger posts it: a department of fewer than three people is
 * rolled up into the Company on the payroll journal (privacy), so their
 * pay budget is the Company's. The commercial lines (sales, supplier
 * costs) are the Company's too, as their journals carry no department.
 * The figures are round and near what the books hold, so Budget against
 * actual reads plausibly (G5): mixed favourable and adverse lines, and
 * "No actuals yet" where nothing is posted.
 */
export const SEED_MONTHLY: readonly (readonly [string, string, number,
  number?])[] = [
  ["Executive office", "6610", 8000], ["Executive office", "6540", 1500],
  ["Retail and branches", "5010", 95000],
  ["Retail and branches", "5020", 48000],
  ["Retail and branches", "5030", 1000],
  ["Retail and branches", "5040", 4000],
  ["Retail and branches", "6530", 2000],
  ["Retail and branches", "6660", 1200],
  ["Corporate banking", "5010", 130000],
  ["Corporate banking", "5020", 66000],
  ["Corporate banking", "5030", 1800],
  ["Corporate banking", "6610", 5000], ["Corporate banking", "6510", 3000],
  ["Operations", "5010", 60000], ["Operations", "5020", 31000],
  ["Operations", "5030", 500], ["Operations", "5040", 1000],
  ["Operations", "6670", 1500],
  ["Credit and risk", "5010", 72000], ["Credit and risk", "5020", 34000],
  ["Credit and risk", "5030", 500], ["Credit and risk", "5430", 2000],
  ["Compliance", "5430", 1500], ["Compliance", "6540", 800],
  ["Finance", "6120", 2000], ["Finance", "6310", 600],
  ["Finance", "6670", 800],
  ["Human resources", "5420", 3000], ["Human resources", "5410", 1500],
  ["Information technology", "6120", 6000],
  ["Information technology", "6660", 1500],
  ["Company", "5010", 260000], ["Company", "5020", 126000],
  ["Company", "5030", 2000], ["Company", "5040", 600],
  ["Company", "5210", 9000], ["Company", "5310", 12000],
  ["Company", "6130", 3000], ["Company", "4010", 17000],
  ["Company", "6110", 2800], ["Company", "6210", 700],
  ["Company", "5430", 4000], ["Company", "6120", 11500, 10],
];

/** A month's budget, every month or only in its one month. */
const rowOf = (aed: number, month?: number): Row =>
  Array.from({ length: 12 }, (_, i) =>
    month === undefined || i === month - 1 ? aed * 100 : 0);

/** The sales register's fee income in a 2026 month, net, in fils (the
 * credit note subtracted). The company's budget for fee income covers it
 * (the register is the company's fee income), so the variance against
 * the register is inside the tolerance and no reason is asked (s3). */
const registerNet = (month: number): number => {
  const key = `2026-${String(month).padStart(2, "0")}`;
  return SALES.filter((x) => x.date.slice(0, 7) === key).reduce((n, x) =>
    n + (x.kind === "credit-note" ? -x.net : x.net), 0);
};

/** Company, 4010: the register's month plus the 17,000.00 a month the
 * budget already held for other fee income. */
const FEES_ROW: Row = Array.from({ length: 12 }, (_, i) =>
  registerNet(i + 1) + 17_000 * 100);

export const SEED_BUDGETS: readonly Budget[] = [{
  id: "bud-s1", year: 2026, version: 1, state: "signed-off",
  cells: {
    ...Object.fromEntries(SEED_MONTHLY.map(([cc, a, aed, month]) =>
      [keyOf(cc, a), rowOf(aed, month)])),
    [keyOf("Company", "4010")]: FEES_ROW,
  },
  by: MAKER, on: "2026-01-05", submittedBy: MAKER, decidedBy: CHECKER,
  decidedOn: "2026-01-12", decideReason: "" }];
