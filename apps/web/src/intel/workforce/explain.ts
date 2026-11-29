import { formatAed } from "@payroll/engine";
import {
  count,
  money,
  text,
  type ExplainInput,
  type Explanation,
  type ExplainValue,
} from "../../components/explain";
import type { WfPerson } from "../../demo/data/intel-workforce-types";
import { dayText } from "./dates";
import { bpsText, type Position } from "./emirati";
import { gapText, type EquityRow } from "./equity";
import type { Figure } from "./whatif";
import type { IntelSettings } from "./types";

/**
 * The explain-why drawers of the module: plain data for the shared
 * panel. Every figure says what went in, which rule it used and that
 * rule's status as the engine reports it, and what it leaves out.
 */

const SCOPE = "UAE mainland rules as read in this repo's research notes";

export const personInputs = (p: WfPerson, asOf: string): ExplainInput[] => [
  { label: "Joined", value: text(dayText(p.joiningDate)),
    from: "Employee record" },
  { label: "Basic pay", value: money(p.basicMonthly),
    from: "Employee record" },
  { label: "Monthly wage (basic plus allowances)",
    value: money(p.monthlyWage), from: "Employee record" },
  { label: "Worker class", value: text(p.workerClass),
    from: "Employee record" },
  { label: "Contract notice", value: count(p.contractNoticeDays,
    `${String(p.contractNoticeDays)} days`), from: "Contract (demo data)" },
  { label: "As at", value: text(dayText(asOf)), from: "Demo date" },
];

const valueOf = (f: Figure): ExplainValue =>
  f.money === null ? text(f.text) : money(f.money);

export function explainFigure(f: Figure, p: WfPerson, asOf: string)
  : Explanation {
  return { id: `intel:${f.id}:${p.id}`, title: f.label,
    subject: p.name, summary: f.text,
    result: { label: f.label, value: valueOf(f) },
    inputs: personInputs(p, asOf),
    rules: [{ text: f.citation, status: f.status,
      statusLabel: null, citation: f.citation }],
    steps: [{ text: f.text, ...(f.money === null ? {}
      : { value: money(f.money) }) },
    ...(f.note === null ? [] : [{ text: f.note }])],
    notComputed: ["Notice pay, deductions and other dues beyond those " +
      "shown are not computed by the engine."], scope: SCOPE };
}

export function explainShare(pos: Position, s: IntelSettings,
  label: string): Explanation {
  return { id: `intel:share:${label}`, title: "Emirati share",
    subject: "The whole company",
    summary: `${String(pos.nationals)} of ${String(pos.base)} counted ` +
      `people are Emirati nationals: ${bpsText(pos.shareBps)} against a ` +
      `target of ${bpsText(s.targetBps ?? 0)}.`,
    result: { label: "Gap in posts", value: count(pos.gap,
      `${String(pos.gap)} posts`) },
    inputs: [
      { label: "People counted", value: count(pos.base,
        `${String(pos.base)} people`), from: `Counting rule: ${
          s.countingRule === "skilled-only" ? "skilled posts only"
            : "all staff"}` },
      { label: "Emirati nationals", value: count(pos.nationals,
        `${String(pos.nationals)} people`), from: "Employee records" },
      { label: "Target share", value: text(bpsText(s.targetBps ?? 0)),
        from: s.targetSource }],
    rules: [{ text: "The target is a sector target, not a legal quota " +
      "for this company. No fine or contribution is computed for a bank " +
      "or an insurer.", status: s.targetSource === "" ? "unsourced"
      : "official", statusLabel: s.targetSource === "" ? null
      : "As entered by HR with its source", citation: s.targetSource === ""
      ? null : s.targetSource }],
    steps: [
      { text: "Share = Emirati nationals / people counted, rounded down" },
      { text: `Posts required = target x people counted, rounded up`,
        value: count(pos.required, `${String(pos.required)} posts`) },
      { text: "Gap = posts required less Emirati nationals, at least 0",
        value: count(pos.gap, `${String(pos.gap)} posts`) }],
    notComputed: ["Any fine, contribution or penalty.",
      "How the regulator counts critical roles (not found in the text " +
        "read)."], scope: SCOPE };
}

export function explainGap(r: EquityRow, analysed: number): Explanation {
  const adj = r.adjustedBps;
  return { id: `intel:equity:${r.id}`, title: `${r.label}: unexplained gap`,
    subject: `${r.group} against ${r.versus.toLowerCase()}`,
    summary: adj === null ? (r.reason ?? "Not worked out.")
      : `Raw gap ${gapText(r.rawBps ?? 0)} of the band midpoint; ` +
        `${gapText(r.explainedBps ?? 0)} is explained by ${
        r.covariates.join(" and ")}; ${gapText(adj)} is left.`,
    result: { label: "Unexplained gap", value: text(adj === null ? "Hidden"
      : gapText(adj)) },
    inputs: [{ label: "People analysed", value: count(analysed,
      `${String(analysed)} people with a rating`),
    from: "Employee records and the mid-year 2026 appraisal ratings" },
    { label: "Compared for", value: text(r.covariates.join(", ")),
      from: "The method" }],
    rules: [{ text: "No group under five people is shown. A gap is a " +
      "question to ask, not a finding.", status: "convention",
    statusLabel: "Our convention", citation: "Product rule, LEDGER 24h" }],
    steps: [{ text: "Pay is basic pay as a share of the middle of the " +
      "grade band" }, { text: "A least-squares fit on the covariates plus " +
      "a group marker gives the gap left at equal tenure and rating" },
    ...(r.costMonthly === null ? [] : [{ text: "Cost to close, a proposal: " +
      `the gap applied to the group's band midpoints, ${formatAed(
        r.costMonthly)} a month`, value: money(r.costMonthly) }])],
    notComputed: ["Bonus, allowances beyond basic pay and any " +
      "individual's circumstances."], scope: SCOPE };
}
