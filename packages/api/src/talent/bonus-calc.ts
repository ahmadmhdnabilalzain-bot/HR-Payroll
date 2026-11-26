import { formatAed, mulDiv, type Fils, type TraceLine } from "@payroll/engine";

/**
 * A bonus proposal from the company's own plan (Ruling 11): monthly
 * basic x bps / 10000 with the plan's rounding. Pure; integer fils.
 * The trace cites no rule: the plan is the company's, not law.
 */
export function proposeBonus(i: { basicMonthly: Fils; rating: number;
  bps: number; rounding: "HALF_UP" | "DOWN"; salaryVersion: number })
  : { amount: Fils; trace: TraceLine } {
  const amount = mulDiv(i.basicMonthly, BigInt(i.bps), 10000n, i.rounding);
  return { amount, trace: { id: "bonus.proposal",
    label: "Proposed bonus (company plan)",
    formula: "monthly basic x bps / 10000",
    inputs: { rating: String(i.rating), bps: String(i.bps),
      basicMonthly: formatAed(i.basicMonthly),
      salaryVersion: String(i.salaryVersion), rounding: i.rounding },
    result: formatAed(amount), rules: [] } };
}

/** `"bonus-"` and the last 12 hex digits of the proposal id. */
export function payCodeFor(proposalId: string): string {
  return `bonus-${proposalId.replace(/-/g, "").slice(-12)}`;
}

/** The trace line HR's edit adds (no rule; an entered amount). */
export function editedTrace(amount: Fils, editedBy: string): TraceLine {
  return { id: "bonus.edited", label: "Bonus amount edited by HR",
    formula: "amount entered by HR", inputs: { editedBy },
    result: formatAed(amount), rules: [] };
}
