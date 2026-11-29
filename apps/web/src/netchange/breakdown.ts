import { fils, type Fils } from "@payroll/engine";

/** The engine's payslip lines, as far as the comparison needs them. */
export interface Line { kind: string; label: string; amount: Fils }
export interface SlipLines {
  earnings: readonly Line[];
  deductions: readonly Line[];
  net: Fils;
}

/** One reason net pay moved: its effect on net (plus is more pay). */
export interface BreakdownLine {
  /** "earning" adds to net, "deduction" takes from it. */
  side: "earning" | "deduction";
  kind: string;
  /** Plain words: "Overtime", "Loan repayment". */
  words: string;
  effect: Fils;
  /** This month's and last month's line, in fils (0 when absent). */
  now: Fils;
  before: Fils;
}

const WORDS: Record<string, string> = {
  basic: "Basic salary", overtime: "Overtime", "rest-day": "Work on a rest day",
  holiday: "Work on a holiday", "leave-encashment": "Leave paid out",
  housing: "Housing allowance", transport: "Transport allowance",
  ticket: "Ticket allowance", "back-pay": "Back pay", gpssa: "Pension",
  loan: "Loan repayment",
};

const words = (kind: string, label: string): string =>
  WORDS[kind] ?? (label !== "" ? label : kind);

const total = (xs: readonly Line[], kind: string, label: string): Fils =>
  fils(xs.filter((x) => x.kind === kind && x.label === label)
    .reduce((n, x) => n + x.amount, 0n));

function side(now: readonly Line[], before: readonly Line[],
  which: BreakdownLine["side"]): BreakdownLine[] {
  const keys = new Map<string, Line>();
  [...now, ...before].forEach((l) => keys.set(`${l.kind}\u0000${l.label}`, l));
  return [...keys.values()].flatMap((l): BreakdownLine[] => {
    const a = total(now, l.kind, l.label);
    const b = total(before, l.kind, l.label);
    if (a === b) return [];
    const delta = a - b;
    return [{ side: which, kind: l.kind, words: words(l.kind, l.label),
      effect: fils(which === "earning" ? delta : -delta), now: a,
      before: b }];
  });
}

/**
 * Why a person's net differs from last month, from the engine's own
 * lines: each earning or deduction that changed, with its effect on net.
 * The effects add up to exactly the change in net (the engine's net is
 * earnings less deductions), so nothing is left unexplained; returns
 * null when there is no earlier payslip to compare with.
 */
export function breakdown(now: SlipLines, before: SlipLines | null):
  BreakdownLine[] | null {
  if (before === null) return null;
  const abs = (x: bigint): bigint => x < 0n ? -x : x;
  return [...side(now.earnings, before.earnings, "earning"),
    ...side(now.deductions, before.deductions, "deduction")]
    .sort((a, b) => abs(b.effect) > abs(a.effect) ? 1
      : abs(b.effect) < abs(a.effect) ? -1 : 0);
}

/** The sum of the effects (for the check against the change in net). */
export const sumEffects = (xs: readonly BreakdownLine[]): bigint =>
  xs.reduce((n, x) => n + x.effect, 0n);
