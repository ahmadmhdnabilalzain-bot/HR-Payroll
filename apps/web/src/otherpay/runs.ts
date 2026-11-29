import type { Fils } from "@payroll/engine";
import { bonusStatus } from "../demo/bonus-state";
import type { DemoState } from "../demo/state";
import type { RunPaid } from "./model";

/**
 * A signed-off bonus run is an Other payment of type bonus, "Not a
 * payroll" (LEDGER 24ba): listed and paid in Other payments, and never
 * added to the next month's wages. The run keeps its own screens, its
 * own chain and its own figures; only its payment record is kept here.
 */
export interface BonusRunRow {
  id: string;
  label: string;
  people: number;
  net: Fils;
  paid: RunPaid | null;
}

export function bonusRunRows(s: Pick<DemoState, "bonusRuns" | "otherPay">)
  : BonusRunRow[] {
  return s.bonusRuns.filter((r) => bonusStatus(r) === "signed").map((r) => ({
    id: r.id, label: r.label, people: r.totals.count, net: r.totals.net,
    paid: s.otherPay.runsPaid?.[r.id] ?? null }));
}
