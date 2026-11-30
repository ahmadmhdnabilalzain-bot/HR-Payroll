import type { Fils } from "@payroll/engine";
import {
  buildStatement,
  expectedItems,
  type ReconPeriod,
} from "./recon";
import type { DemoCompany } from "./types";

/**
 * Seeds for the pay run's chain and the bank's returned lines
 * (FICTIONAL, deterministic). They add no figure to the default story:
 * the Finance step is the one the story already shows, now named in
 * data; the returned lines are read off the statement the demo bank
 * already sends.
 */

/**
 * The Finance step of the seeded run, beside the maker and checker: who
 * checked it (a roster employee id) and the times, on the demo's day.
 */
export const RUN_CHAIN_SEED = {
  /** The roster employee who holds the Finance officer seat. */
  financeEmployeeId: "emp-026",
  /** HR prepared the run at this time (HH:MM, demo clock). */
  makerAt: "09:30",
  /** Finance checked the run at this time (HH:MM, demo clock). */
  financeAt: "09:38",
} as const;

/** One credit the bank gave back, as a result list shows it. */
export interface ReturnedLine {
  /** The bank's reference of the returned line. */
  reference: string;
  /** The reference of the credit it gives back. */
  creditReference: string;
  employeeId: string | null;
  name: string;
  amount: Fils;
  /** ISO date the bank returned it. */
  on: string;
  /** Why, as the bank said it: "Account closed". */
  why: string;
  /** The reconciliation exception that holds it. */
  exceptionId: string;
}

const sentence = (t: string): string => {
  const x = t.trim().toLowerCase();
  return x === "" ? "" : x.charAt(0).toUpperCase() + x.slice(1);
};

/** The sample list of returned lines for a month: none in September. */
export function sampleReturnedLines(c: DemoCompany, period: ReconPeriod)
  : ReturnedLine[] {
  const st = buildStatement(c, period);
  const items = expectedItems(c, period);
  const out: ReturnedLine[] = [];
  for (const back of st.lines) {
    if (back.returnOf === null) continue;
    const credit = st.lines.find((l) => l.reference === back.returnOf);
    const item = items.find((i) => i.ourRef === back.ourRef);
    if (credit === undefined || item === undefined) continue;
    const why = sentence(back.narrative.replace(/^RETURNED CREDIT\s*/i, "")
      .replace(back.ourRef ?? "", ""));
    out.push({ reference: back.reference, creditReference: credit.reference,
      employeeId: item.employeeId, name: item.name, amount: back.amount,
      on: back.date, why, exceptionId: `x:ret:${credit.id}` });
  }
  return out;
}
