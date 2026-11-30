import { fils, type Fils } from "@payroll/engine";
import type { FxItem } from "./effects";

/**
 * A leaver's expense claims, loans and fines worked into the final
 * settlement (24ap). Pure fils arithmetic on records the desk already
 * has: a signed-off claim is added; a loan or advance is taken off by
 * what is still owed of it (the principal asked for, plus the balance
 * of earlier loans); a fine to recover is taken off. The settlement's
 * own figure (gratuity and leave pay) is the engine's and is never
 * changed here. With none of these the adjustment is zero, so the
 * untouched story's 191,702.27 stays as it is.
 */
export interface LeaverLine {
  id: string;
  label: string;
  /** Signed: a claim is added (positive), the rest are taken off. */
  amount: Fils;
  href: string;
}

export interface LeaverFx {
  lines: LeaverLine[];
  /** Sum of the lines, signed. */
  adjust: Fils;
}

export interface LoanBalance { ref: string; balance: Fils }

export function leaverFx(items: readonly FxItem[], employeeId: string,
  earlier: readonly LoanBalance[]): LeaverFx {
  const lines: LeaverLine[] = [];
  for (const l of earlier) {
    if (l.balance > 0n) {
      lines.push({ id: `loan:${l.ref}`, label: `Loan balance ${l.ref}`,
        amount: fils(-l.balance), href: "" });
    }
  }
  for (const i of items.filter((x) => x.employeeId === employeeId)) {
    if (i.kind === "claim" || i.kind === "correction") {
      if (i.direction === "pay") {
        lines.push({ id: i.id, label: i.label, amount: i.amount,
          href: i.href });
      }
    } else {
      lines.push({ id: i.id, label: i.label,
        amount: fils(-(i.principal ?? i.amount)), href: i.href });
    }
  }
  return { lines, adjust: fils(lines.reduce((n, l) => n + l.amount, 0n)) };
}

/** The settlement after the adjustments; never below zero. */
export function settledNet(total: Fils, fx: LeaverFx): Fils {
  const n = total + fx.adjust;
  return fils(n < 0n ? 0n : n);
}

/** What the adjustments take beyond the settlement (not recovered). */
export function unrecovered(total: Fils, fx: LeaverFx): Fils {
  const n = total + fx.adjust;
  return fils(n < 0n ? -n : 0n);
}

/**
 * A loan's balance rolled one month on: the instalment is taken from
 * what was left after the last run, never more than is left. The
 * month after the October run starts from October's balance after its
 * (capped) instalment, so it does not stay at the October figure.
 */
export function rollBalance(after: Fils, instalment: Fils)
  : { taken: Fils; after: Fils } {
  const taken = instalment < after ? instalment : after;
  return { taken: fils(taken), after: fils(after - taken) };
}
