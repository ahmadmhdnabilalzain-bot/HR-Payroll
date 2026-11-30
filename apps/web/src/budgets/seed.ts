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

/** Cost centre (a department's English name), account, AED a month. */
export const SEED_MONTHLY: readonly (readonly [string, string, number])[] = [
  ["Executive office", "5010", 60000], ["Executive office", "5020", 18000],
  ["Executive office", "6610", 8000], ["Executive office", "6540", 1500],
  ["Retail and branches", "5010", 85000],
  ["Retail and branches", "5020", 24000],
  ["Retail and branches", "5040", 4000],
  ["Retail and branches", "6530", 2000],
  ["Retail and branches", "6660", 1200],
  ["Corporate banking", "5010", 70000], ["Corporate banking", "5020", 20000],
  ["Corporate banking", "6610", 5000], ["Corporate banking", "6510", 3000],
  ["Operations", "5010", 55000], ["Operations", "5040", 6000],
  ["Operations", "6210", 2500], ["Operations", "6670", 1500],
  ["Credit and risk", "5010", 40000], ["Credit and risk", "5020", 11000],
  ["Credit and risk", "5430", 2000],
  ["Compliance", "5010", 28000], ["Compliance", "5430", 1500],
  ["Compliance", "6540", 800],
  ["Finance", "5010", 30000], ["Finance", "6120", 2000],
  ["Finance", "6310", 600], ["Finance", "6670", 800],
  ["Human resources", "5010", 26000], ["Human resources", "5420", 3000],
  ["Human resources", "5430", 2000], ["Human resources", "5410", 1500],
  ["Information technology", "5010", 25000],
  ["Information technology", "6120", 6000],
  ["Information technology", "6660", 1500],
  ["Company", "5210", 9000], ["Company", "5310", 12000],
  ["Company", "6130", 3000], ["Company", "4010", 120000],
];

const flat = (aed: number): Row =>
  Array.from({ length: 12 }, () => aed * 100);

export const SEED_BUDGETS: readonly Budget[] = [{
  id: "bud-s1", year: 2026, version: 1, state: "signed-off",
  cells: Object.fromEntries(SEED_MONTHLY.map(([cc, a, aed]) =>
    [keyOf(cc, a), flat(aed)])),
  by: MAKER, on: "2026-01-05", submittedBy: MAKER, decidedBy: CHECKER,
  decidedOn: "2026-01-12", decideReason: "" }];
