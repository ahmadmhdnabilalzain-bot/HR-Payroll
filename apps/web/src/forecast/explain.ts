import { fils, type Fils } from "@payroll/engine";
import {
  count,
  money,
  type Explanation,
  type ExplainInput,
  type ExplainRule,
  type ExplainStep,
} from "../components/explain/types";
import { shiftMonth } from "../billing/dates";
import type { RoundingMode } from "../billing/handoff";
import {
  AVERAGE_OF_MONTHS,
  BEST_HOURS_UPLIFT,
  BEST_LIFT_POINTS,
  CHANCE_CAP,
  WORST_CUT_OFF,
  WORST_HOURS_CUT,
  type MonthFigure,
  type Scenario,
} from "./scenario";
import type { Say } from "./words";

/**
 * The working behind each forecast figure, in the reader's language.
 * Money stays a money value (the panel draws it, so Hide amounts masks
 * it); no amount is written into a sentence. Every sum is exact: the
 * steps add up to the result. Each says what is left out, and that the
 * figure is a forecast, not booked revenue.
 */
export interface ExCtx {
  say: Say;
  scenario: Scenario;
  /** The first month shown: overdue pipeline is counted in it. */
  first: string;
  /** The last month with logged hours, or null. */
  lastActual: string | null;
  /** Open opportunities expected after the last month shown. */
  beyond: number;
  lastShown: string;
  monthName(month: string): string;
  stageName(id: string): string;
  personName(id: string): string;
  projectName(id: string): string;
  /** Hours to two decimals for reading. */
  hours(minutes: number): number;
}

const f = (n: number): Fils => fils(BigInt(n));

const rule = (say: Say, text: string): ExplainRule => ({ text,
  status: "convention", statusLabel: null,
  citation: say("fc.ex.working") });

const viewOf = (c: ExCtx): string => c.say(c.scenario === "best"
  ? "fc.best" : c.scenario === "worst" ? "fc.worst" : "fc.expected");

/** The chance rule of the view, with the constants it uses. */
function chanceRule(c: ExCtx): ExplainRule {
  const { say } = c;
  const text = c.scenario === "best"
    ? say("fc.rule.best", { points: BEST_LIFT_POINTS, cap: CHANCE_CAP })
    : c.scenario === "worst"
      ? say("fc.rule.worst", { cut: WORST_CUT_OFF })
      : say("fc.rule.expected");
  return rule(say, text);
}

const hoursText = (c: ExCtx, minutes: number): string =>
  c.say("fc.ex.hoursText", { h: c.hours(minutes) });

const base = (c: ExCtx, kind: "pipe" | "bill" | "total", m: MonthFigure,
  subject: string): Pick<Explanation, "id" | "title" | "subject" |
  "summary" | "scope"> => {
  const month = c.monthName(m.month);
  return { id: `forecast:${c.scenario}:${kind}:${m.month}`,
    title: c.say(`fc.ex.title.${kind}`, { month }), subject,
    summary: c.say(`fc.ex.summary.${kind}`, { month, view: viewOf(c) }),
    scope: c.say("fc.ex.scope") };
};

/** The pipeline part of a month: one line per open opportunity. */
export function pipeExplain(m: MonthFigure, c: ExCtx): Explanation {
  const { say } = c;
  const steps: ExplainStep[] = m.pipe.map((l) => ({
    text: say(l.overdue ? "fc.ex.pipeOverdue" : "fc.ex.pipeRow",
      { name: l.name, stage: c.stageName(l.stage), chance: l.chance }),
    value: money(f(l.weighted)), op: "add" as const }));
  steps.push({ text: say("fc.ex.total"), value: money(f(m.pipeAmt)),
    op: "total" });
  const inputs: ExplainInput[] = m.pipe.map((l) => ({
    label: say("fc.ex.inputValue", { name: l.name }),
    value: money(f(l.value)), from: say("fc.ex.fromCrm") }));
  const rules = [chanceRule(c), rule(say, say("fc.rule.open"))];
  if (m.month === c.first) {
    rules.push(rule(say, say("fc.rule.overdue",
      { month: c.monthName(c.first) })));
  }
  const left = [say("fc.ex.left.won")];
  if (c.beyond > 0) left.push(say("fc.ex.left.beyond",
    { n: c.beyond, month: c.monthName(c.lastShown) }));
  return { ...base(c, "pipe", m, c.monthName(m.month)),
    result: { label: say("fc.ex.result.pipe"), value: money(f(m.pipeAmt)) },
    inputs, rules, steps, notComputed: left };
}

const MODE = { "half-up": "fc.mode.half-up",
  "half-even": "fc.mode.half-even", down: "fc.mode.down",
  up: "fc.mode.up" } as const satisfies Record<RoundingMode, string>;

/** The hours part of a month: one line per person and project. */
export function billExplain(m: MonthFigure, c: ExCtx): Explanation {
  const { say } = c;
  const forecast = m.forecastHours;
  const steps: ExplainStep[] = m.bill.map((l) => ({
    text: say(l.basis === "logged" ? "fc.ex.billLogged"
      : "fc.ex.billAverage", { name: c.personName(l.employeeId),
      project: c.projectName(l.projectId), hours: c.hours(l.minutes) }),
    value: money(f(l.amountFils)), op: "add" as const }));
  steps.push({ text: say("fc.ex.total"), value: money(f(m.billing)),
    op: "total" });
  const months = c.lastActual === null ? "" : Array.from(
    { length: AVERAGE_OF_MONTHS }, (_, i) => c.monthName(
      shiftMonth(c.lastActual ?? "", i - AVERAGE_OF_MONTHS + 1)))
    .join(", ");
  const inputs: ExplainInput[] = m.bill.flatMap((l) => {
    const who = { name: c.personName(l.employeeId),
      project: c.projectName(l.projectId) };
    return [
      { label: say("fc.ex.inputHours", who),
        value: count(l.minutes, hoursText(c, l.minutes)),
        from: say("fc.ex.fromHours", { months: forecast ? months
          : c.monthName(m.month) }) },
      { label: say("fc.ex.inputRate", who), value: money(f(l.rateFils)),
        from: say("fc.ex.fromRates") }];
  });
  const rules: ExplainRule[] = [rule(say, say(forecast
    ? "fc.rule.average" : "fc.rule.logged", { n: AVERAGE_OF_MONTHS }))];
  if (forecast) {
    rules.push(rule(say, c.scenario === "best"
      ? say("fc.rule.hoursBest", { pct: BEST_HOURS_UPLIFT })
      : c.scenario === "worst"
        ? say("fc.rule.hoursWorst", { pct: WORST_HOURS_CUT })
        : say("fc.rule.hoursExpected")));
  }
  const seen = new Set<string>();
  for (const l of m.bill) {
    if (seen.has(l.projectId)) continue;
    seen.add(l.projectId);
    rules.push(rule(say, say("fc.rule.round", {
      project: c.projectName(l.projectId), mode: say(MODE[l.rounding]) })));
  }
  const left = [say("fc.ex.left.tax")];
  if (m.unpricedMinutes > 0) left.push(say("fc.ex.left.unpriced",
    { h: c.hours(m.unpricedMinutes) }));
  if (m.bill.length === 0) left.push(say("fc.ex.left.none"));
  return { ...base(c, "bill", m, c.monthName(m.month)),
    result: { label: say("fc.ex.result.bill"), value: money(f(m.billing)) },
    inputs, rules, steps, notComputed: left };
}

/** The month's total: the two parts added. */
export function totalExplain(m: MonthFigure, c: ExCtx): Explanation {
  const { say } = c;
  return { ...base(c, "total", m, c.monthName(m.month)),
    result: { label: say("fc.ex.result.total"), value: money(f(m.total)) },
    inputs: [], rules: [chanceRule(c)],
    steps: [
      { text: say("fc.ex.partCrm"), value: money(f(m.pipeAmt)), op: "add" },
      { text: say("fc.ex.partBill"), value: money(f(m.billing)),
        op: "add" },
      { text: say("fc.ex.total"), value: money(f(m.total)),
        op: "total" }],
    notComputed: [say("fc.ex.left.won"), say("fc.ex.left.tax")] };
}
