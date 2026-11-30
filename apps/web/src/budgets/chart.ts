import type { DemoData } from "../demo/data/types";
import {
  ACCOUNTS,
  accountOf,
  PAY_ACCOUNTS,
  type LedgerAccount,
} from "../ledger/accounts";

/** The cost centre of a line that carries no department. */
export const COMPANY = "Company";

export interface CostCentre {
  /** The department's English name: what the ledger's lines carry. */
  key: string;
  en: string;
  ar: string;
}

/** Cost centres: the demo's departments, then "Company". */
export const costCentres = (d: DemoData): CostCentre[] => [
  ...d.departments().map((x) => ({ key: x.name.en, en: x.name.en,
    ar: x.name.ar })),
  { key: COMPANY, en: "Company", ar: "الشركة" },
];

/** The chart's expense and income accounts (both modes; the ledger
 * chart is the one list). */
export const BUDGET_ACCOUNTS: readonly LedgerAccount[] = ACCOUNTS.filter(
  (a) => a.profile === undefined &&
    (a.type === "expense" || a.type === "income"));

export const isBudgetAccount = (code: string): boolean => {
  const a = accountOf(code);
  return a !== undefined && (a.type === "expense" || a.type === "income");
};

export const isIncome = (code: string): boolean =>
  accountOf(code)?.type === "income";

/** A pay-confidential account: masked without the view-pay-cost grant. */
export const isPayAccount = (code: string): boolean =>
  PAY_ACCOUNTS.includes(code);
