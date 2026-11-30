import { fils } from "@payroll/engine";
import {
  count,
  money,
  text,
  type ExplainStep,
  type Explanation,
} from "../components/explain/types";
import { rulesOf } from "../demo/data/run-explain";
import type { MidRow } from "./midmonth";

/**
 * The explain drawers of one mid-month salary change: the net pay it
 * moves (days at each rate, then every effect on the payslip, adding
 * up to the fils) and the pro-rated amount itself (the old part and the
 * new part). English, like the run's explanations.
 */
export function midMonthExplain(r: MidRow, name: string, scope: string)
  : Explanation {
  const sp = r.split;
  const dGross = r.after.gross - r.before.gross;
  const other = dGross - sp.change;
  const dDed = r.after.totalDeductions - r.before.totalDeductions;
  const steps: ExplainStep[] = [
    { text: "Net pay before the change", value: money(r.netBefore),
      op: "add" },
  ];
  if (r.applied) {
    const op = (x: bigint) => x < 0n ? "less" as const : "add" as const;
    const abs = (x: bigint) => fils(x < 0n ? -x : x);
    steps.push({ text: `Basic and allowances, ${sp.old.days} days at the ` +
      `old rate and ${sp.new.days} at the new`,
    value: money(abs(sp.change)), op: op(sp.change) });
    if (other !== 0n) {
      steps.push({ text: "Other pay that follows the basic (overtime)",
        value: money(abs(other)), op: op(other) });
    }
    if (dDed !== 0n) {
      steps.push({ text: "Deductions that follow the new pay",
        value: money(abs(dDed)), op: dDed < 0n ? "add" : "less" });
    }
  }
  steps.push({ text: r.applied ? "Net pay with the change"
    : "Net pay, unchanged (the change is only a flag)",
  value: money(r.netAfter), op: "total" });
  return {
    id: `midmonth:${r.id}`,
    title: "Mid-month salary change",
    subject: name,
    summary: r.applied ? "The month is split by calendar days between " +
      "the old and the new pay, and the payslip is worked out again."
      : "The company policy keeps a mid-month change a flag, or it " +
        "is not signed off yet: no pay figure reads it.",
    result: { label: "Change in net pay",
      value: money(fils(r.netAfter - r.netBefore)) },
    inputs: [
      { label: "Effective date", value: text(sp.effective),
        from: "HR, signed off by the General manager" },
      { label: "Days at the old rate", value: count(sp.old.days,
        `${sp.old.days} of ${sp.daysInMonth}`), from: "Calendar days" },
      { label: "Days at the new rate", value: count(sp.new.days,
        `${sp.new.days} of ${sp.daysInMonth}`), from: "Calendar days" },
      { label: "Old basic and allowances a month",
        value: money(sp.monthlyBefore), from: "Employee record" },
      { label: "New basic and allowances a month",
        value: money(fils(sp.new.basicRate + sp.new.allowanceRate)),
        from: "The change entered by HR" },
      { label: "Change in net pay if pro-rated",
        value: money(fils(r.netIfProrated - r.netBefore)),
        from: "Payroll engine" },
    ],
    rules: rulesOf(r.trace),
    steps,
    notComputed: ["Each allowance is moved in proportion to its old " +
      "share; the split by allowance type is not read from the change."],
    scope,
  };
}

/** The pro-rated amount: the old part and the new part, added. */
export function midMonthPayExplain(r: MidRow, name: string, scope: string)
  : Explanation {
  const sp = r.split;
  return {
    id: `midmonth-pay:${r.id}`,
    title: "Pro-rated basic and allowances",
    subject: name,
    summary: "Each part is the monthly rate times its days over the " +
      "days in the month, rounded once, with the pack's rounding mode.",
    result: { label: "Basic and allowances of the month",
      value: money(sp.total) },
    inputs: [
      { label: "Days in the month", value: count(sp.daysInMonth,
        `${sp.daysInMonth} days`), from: "Calendar" },
      { label: "Old rate a month", value: money(sp.monthlyBefore),
        from: "Employee record" },
      { label: "New rate a month", value: money(fils(sp.new.basicRate +
        sp.new.allowanceRate)), from: "The change entered by HR" },
    ],
    rules: rulesOf(r.trace),
    steps: [
      { text: `${sp.old.days} days at the old rate`,
        value: money(sp.old.total), op: "add" },
      { text: `${sp.new.days} days at the new rate`,
        value: money(sp.new.total), op: "add" },
      { text: "Basic and allowances of the month",
        value: money(sp.total), op: "total" },
    ],
    notComputed: [],
    scope,
  };
}
