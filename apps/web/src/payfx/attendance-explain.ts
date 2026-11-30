import { fils, type AttendancePayPolicy } from "@payroll/engine";
import {
  count,
  money,
  text,
  type ExplainStep,
  type Explanation,
} from "../components/explain/types";
import { rulesOf } from "../demo/data/run-explain";
import type { AttRow } from "./attendance";

/**
 * The explain drawer of one person's attendance in pay: the days the
 * cut-off day lets count, the policies, the engine's trace (its rules
 * with their source and status) and a working that adds up to the
 * change in net pay to the fils. English, like the run's explanations.
 */
const hm = (m: number): string => {
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r === 0 ? `${h}h` : `${h}h ${r}m`;
};

const kindCap = (r: AttRow): bigint | null => {
  const l = r.trace.find((x) => x.id.endsWith("#early-leaving"));
  const v = l?.inputs["kindCap"];
  return v === undefined || v === "none" ? null : BigInt(v);
};

export function attendanceExplain(r: AttRow, name: string,
  policy: AttendancePayPolicy, scope: string): Explanation {
  const steps: ExplainStep[] = [
    { text: "Net pay before attendance", value: money(r.netBefore),
      op: "add" },
  ];
  if (r.shortTaken > 0n) {
    steps.push({ text: `Early leaving, ${hm(r.plan.shortMinutes)} short`,
      value: money(r.shortTaken), op: "less" });
  }
  const cap = kindCap(r);
  if (r.shortAsked > 0n && cap !== null) {
    steps.push({ text: "Article 25 limit for this kind of deduction",
      limit: { used: r.shortTaken, cap: fils(cap) } });
  }
  if (r.extraPay > 0n) {
    steps.push({ text: `Extra hours, ${hm(r.plan.extraMinutes)}`,
      value: money(r.extraPay), op: "add" });
  }
  // Another deduction the shared overall limit now holds back.
  const moved = r.after.totalDeductions - r.before.totalDeductions -
    r.shortTaken;
  if (moved !== 0n) {
    steps.push({ text: "Other deductions moved by the overall limit",
      value: money(fils(moved < 0n ? -moved : moved)),
      op: moved < 0n ? "add" : "less" });
  }
  if (r.carriedPay > 0n) {
    steps.push({ text: "Extra hours of the month before",
      value: money(r.carriedPay), op: "add" });
  }
  steps.push({ text: "Net pay with attendance", value: money(r.netAfter),
    op: "total" });
  const off = policy.shortDay === "flag" && policy.extraHours === "flag";
  return {
    id: `attpay:${r.employeeId}`,
    title: "Attendance in pay",
    subject: name,
    summary: off ? "The company's policy keeps attendance a flag: no " +
      "pay figure reads it." : "What the counted attendance days change " +
      "in this person's pay, under the company's policy.",
    result: { label: "Change in net pay",
      value: money(fils(r.netAfter - r.netBefore)) },
    inputs: [
      { label: "Days counted", value: text(`${r.plan.window.from} to ` +
        r.plan.window.to), from: "Pay settings, cut-off day" },
      { label: "Minutes short", value: count(r.plan.shortMinutes,
        hm(r.plan.shortMinutes)), from: "Attendance log" },
      { label: "Extra minutes not already paid",
        value: count(r.plan.extraMinutes, hm(r.plan.extraMinutes)),
        from: "Attendance log, less approved overtime" },
      { label: "Grace a day", value: count(policy.graceMinutes,
        `${policy.graceMinutes} min`), from: "Attendance in pay" },
      { label: "Waiting for another run", value: count(
        r.plan.outside.length, `${r.plan.outside.length} days`),
      from: "Pay settings, cut-off day" },
    ],
    rules: rulesOf(r.trace),
    steps,
    notComputed: [
      "Night minutes are not read from attendance: extra hours are " +
        "priced at the normal overtime rate.",
      ...(r.shortDeferred > 0n ? ["Part of the early-leaving deduction " +
        "is above the Article 25 limit and waits for a later month."]
        : []),
    ],
    scope,
  };
}
