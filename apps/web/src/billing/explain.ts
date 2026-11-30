import { fils, type Fils } from "@payroll/engine";
import {
  count,
  money,
  type Explanation,
  type ExplainInput,
  type ExplainRule,
  type ExplainStep,
} from "../components/explain/types";
import type { T } from "../i18n/t";
import { type Billable, hoursOf, type LineCalc } from "./calc";
import type { InvoiceDraftHandoff, RoundingMode } from "./handoff";
import type { BillProject } from "./types";

/**
 * The working behind each billing figure, in the reader's language.
 * Money stays a money value (the panel draws it, so Hide amounts masks
 * it); no amount is ever written into a sentence. Every sum is exact:
 * the panel checks that the steps add up to the result.
 */
export interface ExCtx {
  t: T;
  name(employeeId: string): string;
  /** Project name in the reader's language. */
  project: string;
  /** "2026-10". */
  period: string;
  signedOnly: boolean;
}

const MODE_KEY = { "half-up": "billing.modeHalfUp",
  "half-even": "billing.modeHalfEven", down: "billing.modeDown",
  up: "billing.modeUp" } as const;

const f = (n: number): Fils => fils(BigInt(n));
const hrs = (t: T, minutes: number): string =>
  t("billing.exMinutesText", { h: hoursOf(minutes) });

const ROUND = (t: T, mode: RoundingMode): ExplainRule => ({
  text: t("billing.exRuleRound", { mode: t(MODE_KEY[mode]) }),
  status: "convention", statusLabel: null,
  citation: t("billing.exWorking") });

const WHICH = (t: T, signedOnly: boolean): ExplainRule => ({
  text: t(signedOnly ? "billing.exRuleSigned" : "billing.exRuleAll"),
  status: "convention", statusLabel: null,
  citation: t("billing.exWorking") });

const RATE = (t: T): ExplainRule => ({ text: t("billing.exRuleRate"),
  status: "convention", statusLabel: null,
  citation: t("billing.exWorking") });

function leftOut(t: T, b: Billable): string[] {
  const out: string[] = [];
  if (b.waitingMinutes > 0) out.push(t("billing.exNotSign",
    { hours: hoursOf(b.waitingMinutes) }));
  if (b.unpricedMinutes > 0) out.push(t("billing.exNotRate",
    { hours: hoursOf(b.unpricedMinutes) }));
  if (b.nonBillableMinutes > 0) out.push(t("billing.exNotInternal",
    { hours: hoursOf(b.nonBillableMinutes) }));
  return out;
}

const base = (c: ExCtx, id: string, title: string, summary: string):
  Pick<Explanation, "id" | "title" | "subject" | "summary" | "scope"> =>
  ({ id, title, subject: c.project, summary,
    scope: c.t("billing.exScope") });

/** Billable hours of a project for a month, person by person. */
export function hoursExplain(p: BillProject, b: Billable, c: ExCtx):
  Explanation {
  const { t } = c;
  const steps: ExplainStep[] = b.lines.map((l) => ({
    text: t("billing.exStepHours", { name: c.name(l.employeeId) }),
    value: count(l.minutes, hrs(t, l.minutes)), op: "add" as const }));
  steps.push({ text: t("billing.exStepTotal"),
    value: count(b.billableMinutes, hrs(t, b.billableMinutes)),
    op: "total" });
  return { ...base(c, `bill:hours:${p.id}:${c.period}`,
    t("billing.exHoursTitle", { project: c.project }),
    t("billing.exSummaryHours", { period: c.period })),
  result: { label: t("billing.exResultHours"),
    value: count(b.billableMinutes, hrs(t, b.billableMinutes)) },
  inputs: b.lines.map((l) => ({ label: c.name(l.employeeId),
    value: count(l.minutes, hrs(t, l.minutes)),
    from: t("billing.exFromEntries", { period: c.period }) })),
  rules: [WHICH(t, c.signedOnly)], steps,
  notComputed: leftOut(t, b) };
}

/** Billable value of a project for a month, person by person. */
export function valueExplain(p: BillProject, b: Billable, c: ExCtx):
  Explanation {
  const { t } = c;
  const priced = b.lines.filter((l) => l.rateFils !== null);
  const steps: ExplainStep[] = priced.map((l) => ({
    text: t("billing.exStepLine", { name: c.name(l.employeeId),
      hours: hoursOf(l.minutes) }),
    value: money(f(l.amountFils)), op: "add" as const }));
  steps.push({ text: t("billing.exStepTotal"),
    value: money(f(b.totalFils)), op: "total" });
  const inputs: ExplainInput[] = priced.map((l) => ({
    label: t("billing.exInputRate") + ": " + c.name(l.employeeId),
    value: money(f(l.rateFils ?? 0)), from: t("billing.exFromRates") }));
  return { ...base(c, `bill:value:${p.id}:${c.period}`,
    t("billing.exValueTitle", { project: c.project }),
    t("billing.exSummaryValue")),
  result: { label: t("billing.exResultValue"),
    value: money(f(b.totalFils)) },
  inputs, rules: [WHICH(t, c.signedOnly), RATE(t),
    ROUND(t, p.rounding)], steps,
  notComputed: [...leftOut(t, b), t("billing.exNotTax")] };
}

/** One person's amount: minutes times the rate over 60, rounded. */
export function lineExplain(p: BillProject, l: LineCalc, c: ExCtx):
  Explanation {
  const { t } = c;
  const mode = t(MODE_KEY[p.rounding]);
  return { ...base(c, `bill:line:${p.id}:${c.period}:${l.employeeId}`,
    t("billing.exLineTitle", { name: c.name(l.employeeId),
      project: c.project }), t("billing.exSummaryLine", { mode })),
  result: { label: t("billing.exResultLine"),
    value: money(f(l.amountFils)) },
  inputs: [
    { label: t("billing.exInputMinutes"),
      value: count(l.minutes, hrs(t, l.minutes)),
      from: t("billing.exFromEntries", { period: c.period }) },
    { label: t("billing.exInputRate"), value: money(f(l.rateFils ?? 0)),
      from: t("billing.exFromRates") }],
  rules: [RATE(t), ROUND(t, p.rounding)],
  steps: [{ text: t("billing.exSummaryLine", { mode }),
    value: money(f(l.amountFils)) }],
  notComputed: [t("billing.exNotTax")] };
}

/** Hours used against the budget, every month. */
export function budgetExplain(p: BillProject,
  perPerson: readonly { employeeId: string; minutes: number }[],
  c: ExCtx): Explanation {
  const { t } = c;
  const used = perPerson.reduce((n, x) => n + x.minutes, 0);
  const steps: ExplainStep[] = perPerson.map((x) => ({
    text: t("billing.exStepHours", { name: c.name(x.employeeId) }),
    value: count(x.minutes, hrs(t, x.minutes)), op: "add" as const }));
  steps.push({ text: t("billing.exStepBudget"),
    value: count(used, hrs(t, used)), op: "total" });
  return { ...base(c, `bill:budget:${p.id}`,
    t("billing.exBudgetTitle", { project: c.project }),
    t("billing.exSummaryBudget")),
  result: { label: t("billing.exResultBudget"),
    value: count(used, hrs(t, used)) },
  inputs: [{ label: t("billing.exInputBudget"),
    value: count(p.budgetMinutes, hrs(t, p.budgetMinutes)),
    from: t("billing.exFromRates") }],
  rules: [{ text: t("billing.exRuleBudget"), status: "convention",
    statusLabel: null, citation: t("billing.exWorking") }],
  steps, notComputed: [] };
}

/** A total across projects: one line per project, added up. */
export function rollupExplain(kind: "hours" | "value", period: string,
  rows: readonly { project: string; minutes: number; fils: number }[],
  c: Pick<ExCtx, "t" | "signedOnly">): Explanation {
  const { t } = c;
  const hours = kind === "hours";
  const sum = rows.reduce((n, r) => n + (hours ? r.minutes : r.fils), 0);
  const v = (n: number) => hours ? count(n, hrs(t, n)) : money(f(n));
  const steps: ExplainStep[] = rows.map((r) => ({ text: r.project,
    value: v(hours ? r.minutes : r.fils), op: "add" as const }));
  steps.push({ text: t("billing.exStepTotal"), value: v(sum),
    op: "total" });
  return { id: `bill:all-${kind}:${period}`,
    title: t(hours ? "billing.tileHours" : "billing.tileValue"),
    subject: period,
    summary: t(hours ? "billing.exSummaryHours" : "billing.exSummaryValue",
      { period }),
    result: { label: t(hours ? "billing.exResultHours"
      : "billing.exResultValue"), value: v(sum) },
    inputs: [], rules: [WHICH(t, c.signedOnly)], steps,
    notComputed: hours ? [] : [t("billing.exNotTax")],
    scope: t("billing.exScope") };
}

/** A draft record's total: its lines added up. */
export function draftExplain(d: InvoiceDraftHandoff, c: ExCtx):
  Explanation {
  const { t } = c;
  const steps: ExplainStep[] = d.lines.map((l) => ({
    text: t("billing.exStepLine", { name: c.name(l.person),
      hours: l.hours }), value: money(f(l.amountFils)),
    op: "add" as const }));
  steps.push({ text: t("billing.exStepTotal"),
    value: money(f(d.totalFils)), op: "total" });
  return { ...base(c, `bill:draft:${d.id}`,
    t("billing.exDraftTitle", { id: d.id }),
    t("billing.exSummaryDraft")),
  result: { label: t("billing.exResultDraft"),
    value: money(f(d.totalFils)) },
  inputs: d.lines.map((l) => ({
    label: t("billing.exInputRate") + ": " + c.name(l.person),
    value: money(f(l.rateFils)), from: t("billing.exFromDraft") })),
  rules: [RATE(t), ROUND(t, d.rounding)], steps,
  notComputed: [t("billing.exNotTax")] };
}
