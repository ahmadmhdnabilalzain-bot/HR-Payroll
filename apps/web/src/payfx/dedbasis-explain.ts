import { fils } from "@payroll/engine";
import {
  money,
  text,
  type ExplainStep,
  type Explanation,
} from "../components/explain/types";
import { rulesOf } from "../demo/data/run-explain";
import { percentText } from "../dedbasis/model";
import type { DedRow } from "./dedbasis";

/**
 * The explain drawer of one deduction under the company's basis policy:
 * the basis, the base amount, the percentage, the Article 25 limit and
 * a working that adds up to the change in net pay to the fils. English,
 * like the run's other explanations.
 */
export function dedbasisExplain(r: DedRow, name: string, scope: string)
  : Explanation {
  const on = r.basis !== null;
  const steps: ExplainStep[] = [
    { text: "Net pay in the run today", value: money(r.netBefore),
      op: "add" }];
  if (on) {
    steps.push({ text: "Give back the deduction as it is today",
      value: money(r.takenBefore), op: "add" });
    steps.push({ text: `Take ${percentText(r.bps)}% of the ${r.basis}, ` +
      "after the Article 25 limits", value: money(r.takenAfter),
      op: "less" });
    steps.push({ text: "Article 25 limit for all deductions together",
      limit: { used: r.after.totalDeductions,
        cap: r.after.caps.overall } });
    const moved = r.after.totalDeductions - r.before.totalDeductions -
      (r.takenAfter - r.takenBefore);
    if (moved !== 0n) {
      steps.push({ text: "Other deductions moved by the overall limit",
        value: money(fils(moved < 0n ? -moved : moved)),
        op: moved < 0n ? "add" : "less" });
    }
  }
  steps.push({ text: on ? "Net pay under the policy"
    : "Net pay stays as it is", value: money(r.netAfter), op: "total" });
  return {
    id: `dedbasis:${r.employeeId}:${r.ref}`,
    title: "Deduction basis",
    subject: name,
    summary: on ? `The company takes this ${r.type} deduction as ` +
      `${percentText(r.bps)}% of the ${r.basis}, not as the fixed sum ` +
      "asked. The payslip says where it was taken from."
      : "The company's policy keeps this deduction as the fixed sum " +
      "asked, with its Article 25 limit read from the earned wage.",
    result: { label: "Change in net pay",
      value: money(fils(r.netAfter - r.netBefore)) },
    inputs: [
      { label: "Deduction in the run today", value: money(r.takenBefore),
        from: `${r.label}, October pay run` },
      ...(on ? [
        { label: `Base: the ${r.basis}`, value: money(r.base),
          from: "This person's October payslip" },
        { label: "Percentage", value: text(`${percentText(r.bps)}%`),
          from: "Deduction basis policy" },
        { label: "Asked for by the policy", value: money(r.asked),
          from: "Base times percentage, rounded down" }] : []),
    ],
    rules: rulesOf(r.trace),
    steps,
    notComputed: [
      ...(r.deferred > 0n ? ["Part of this deduction is above the " +
        "Article 25 limit and waits for a later month."] : []),
      "Only deductions already in the October run are read here: " +
        "fines and loans decided later reach the next run as they are.",
    ],
    scope,
  };
}
