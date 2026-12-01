import { type Basis, billable, rateFor, roundDiv } from "../billing/calc";
import { monthOf, shiftMonth } from "../billing/dates";
import type { RoundingMode } from "../billing/handoff";
import type { BillEntry, BillProject, PersonInfo } from "../billing/types";

/**
 * Revenue forecast by month: pure and exact, no clock, no store. Two
 * parts, the sales pipeline and the project hours at their rates, each
 * in three views. A forecast only: nothing here is booked revenue, a
 * sale, or a ledger line, and nothing here changes any record.
 *
 * Every number the views use is a named constant below, so the working
 * on screen and the code say the same thing.
 */
export type Scenario = "best" | "expected" | "worst";
export const SCENARIOS: readonly Scenario[] = ["best", "expected", "worst"];

/** The demo month and the eleven after it: twelve months, rolling from
 * the demo's date (never the real clock). */
export const MONTHS_SHOWN = 12;
/** Best: a stage's chance is raised by this many points, capped. */
export const BEST_LIFT_POINTS = 15;
/** A chance is never above this (percent). */
export const CHANCE_CAP = 100;
/** Worst: a stage below this chance (percent) counts as nothing. */
export const WORST_CUT_OFF = 50;
/** Hours ahead are the average of this many last actual months. */
export const AVERAGE_OF_MONTHS = 2;
/** Best: forecast hours are this much higher (percent). */
export const BEST_HOURS_UPLIFT = 10;
/** Worst: forecast hours are this much lower (percent). */
export const WORST_HOURS_CUT = 20;
/** Expected is the plain average (percent of it). */
export const FULL_HOURS = 100;

/** Percent of the average hours a view uses. */
export const hoursPercent = (s: Scenario): number =>
  s === "best" ? FULL_HOURS + BEST_HOURS_UPLIFT
    : s === "worst" ? FULL_HOURS - WORST_HOURS_CUT : FULL_HOURS;

export interface Stage {
  id: string;
  /** Chance of winning, 0 to 100. */
  probability: number;
  kind: "open" | "won" | "lost";
}

export interface Opp {
  id: string;
  name: string;
  stage: string;
  /** Fils. */
  value: number;
  /** ISO date the deal is expected to close. */
  closeBy: string;
}

/** The chance a view uses for an open stage, in percent. */
export function chanceFor(probability: number, s: Scenario): number {
  if (s === "best") return Math.min(CHANCE_CAP, probability +
    BEST_LIFT_POINTS);
  if (s === "worst") return probability < WORST_CUT_OFF ? 0 : probability;
  return probability;
}

/** The stages with the view's chance on every open stage (won and lost
 * stages are left as they are: they never weigh anything). */
export function scenarioStages(stages: readonly Stage[], s: Scenario):
  Stage[] {
  return stages.map((x) => x.kind !== "open" ? x
    : { ...x, probability: chanceFor(x.probability, s) });
}

/** The months shown: the demo month and the next ones, `YYYY-MM`. */
export const monthsFrom = (asOf: string, n: number = MONTHS_SHOWN):
  string[] => Array.from({ length: n }, (_, i) =>
  shiftMonth(monthOf(asOf), i));

export interface PipeLine {
  id: string;
  name: string;
  stage: string;
  value: number;
  /** The chance used, in percent. */
  chance: number;
  weighted: number;
  /** Month it is counted in. */
  month: string;
  /** Its own close month was before the first month shown. */
  overdue: boolean;
}

export interface Pipeline {
  lines: PipeLine[];
  /** Open opportunities expected after the last month shown. */
  beyond: number;
}

/** Value times the chance in percent, rounded half up, in fils. The
 * same rounding the CRM's own weighting uses (value * chance / 100). */
export const weightOf = (value: number, pct: number): number =>
  Math.floor((2 * value * pct + 100) / 200);

/**
 * The open pipeline for a view. Only an opportunity whose stage is a
 * known open stage counts: a won or a lost one never does. It is
 * counted in the month of its close date; one whose close date is
 * before the first month shown is counted in the first month, as
 * overdue. One after the last month shown is left out (counted in
 * `beyond`). The weighting is the CRM's own `forecastRows`, fed with
 * the view's chances.
 */
export function pipeline(opps: readonly Opp[], stages: readonly Stage[],
  s: Scenario, months: readonly string[]): Pipeline {
  const first = months[0] ?? "";
  const last = months[months.length - 1] ?? "";
  const open = new Set(stages.filter((x) => x.kind === "open")
    .map((x) => x.id));
  const chance = new Map(scenarioStages(stages, s).map((x) =>
    [x.id, x.probability] as const));
  const lines: PipeLine[] = [];
  let beyond = 0;
  for (const o of opps) {
    if (!open.has(o.stage)) continue;
    const pct = chance.get(o.stage) ?? 0;
    const own = monthOf(o.closeBy);
    if (own > last) { beyond += 1; continue; }
    lines.push({ id: o.id, name: o.name, stage: o.stage, value: o.value,
      chance: pct, weighted: weightOf(o.value, pct),
      month: own < first ? first : own, overdue: own < first });
  }
  lines.sort((a, b) => a.month.localeCompare(b.month) ||
    a.id.localeCompare(b.id));
  return { lines, beyond };
}

export interface BillLine {
  projectId: string;
  employeeId: string;
  /** Minutes the amount is for: logged, or the view's forecast. */
  minutes: number;
  rateFils: number;
  rateFrom: "person" | "role";
  amountFils: number;
  rounding: RoundingMode;
  /** From logged hours, or forecast from the last actual months. */
  basis: "logged" | "average";
  /** For a forecast: the minutes of each last actual month. */
  from: readonly number[];
}

export interface BillPart {
  lines: BillLine[];
  /** Minutes of people with no rate: shown, never priced. */
  unpricedMinutes: number;
}

/** Every logged entry, whatever its sign-off or billable flag. */
export const lastActualMonth = (entries: readonly BillEntry[]):
  string | null => entries.reduce<string | null>((m, e) => {
  const x = monthOf(e.date);
  return m === null || x > m ? x : m;
}, null);

const basisFor = (period: string, person: (id: string) => PersonInfo):
  Basis => ({ period, signedOnly: false, signed: () => true, person });

/**
 * The billing part of one month. A month up to the last actual month
 * is the billable hours logged in it, each person at their rate (a
 * person's own rate beats the role's, `rateFor`), rounded by the
 * project's mode. A later month is forecast for every active project:
 * per person, the average billable minutes of the last two actual
 * months, times the view's percent, at the same rate and rounding. A
 * person with no rate is never priced.
 */
export function billingPart(projects: readonly BillProject[],
  entries: readonly BillEntry[], person: (id: string) => PersonInfo,
  month: string, lastActual: string | null, s: Scenario): BillPart {
  if (lastActual === null) return { lines: [], unpricedMinutes: 0 };
  const lines: BillLine[] = [];
  let unpriced = 0;
  for (const p of projects) {
    if (month <= lastActual) {
      const b = billable(p, entries, basisFor(month, person));
      unpriced += b.unpricedMinutes;
      for (const l of b.lines) {
        if (l.rateFils === null || l.rateFrom === null) continue;
        lines.push({ projectId: p.id, employeeId: l.employeeId,
          minutes: l.minutes, rateFils: l.rateFils, rateFrom: l.rateFrom,
          amountFils: l.amountFils, rounding: p.rounding,
          basis: "logged", from: [] });
      }
      continue;
    }
    if (p.status !== "active") continue;
    const recent = Array.from({ length: AVERAGE_OF_MONTHS }, (_, i) =>
      billable(p, entries, basisFor(shiftMonth(lastActual, -i), person)));
    const ids = [...new Set(recent.flatMap((b) =>
      b.lines.map((l) => l.employeeId)))].sort();
    for (const id of ids) {
      const mins = recent.map((b) => b.lines.find((l) =>
        l.employeeId === id)?.minutes ?? 0);
      const rate = rateFor(p, person(id));
      const sum = mins.reduce((n, x) => n + x, 0);
      if (rate === null) { unpriced += sum; continue; }
      const pct = hoursPercent(s);
      lines.push({ projectId: p.id, employeeId: id,
        minutes: roundDiv(sum * pct, AVERAGE_OF_MONTHS * FULL_HOURS,
          "half-up"),
        rateFils: rate.rateFils, rateFrom: rate.from,
        amountFils: roundDiv(sum * rate.rateFils * pct,
          AVERAGE_OF_MONTHS * FULL_HOURS * 60, p.rounding),
        rounding: p.rounding, basis: "average", from: mins });
    }
  }
  return { lines, unpricedMinutes: unpriced };
}

export interface MonthFigure {
  month: string;
  pipeAmt: number;
  billing: number;
  total: number;
  pipe: PipeLine[];
  bill: BillLine[];
  unpricedMinutes: number;
  /** The month holds forecast hours rather than logged hours. */
  forecastHours: boolean;
  overdue: number;
}

export interface Forecast {
  scenario: Scenario;
  months: MonthFigure[];
  lastActual: string | null;
  beyond: number;
}

export interface ForecastIn {
  /** The demo's date (ISO). */
  asOf: string;
  opps: readonly Opp[];
  stages: readonly Stage[];
  projects: readonly BillProject[];
  entries: readonly BillEntry[];
  person(id: string): PersonInfo;
}

const sum = (xs: readonly number[]): number => xs.reduce((n, x) => n + x,
  0);

/** One view of the forecast: every month's two parts and total. */
export function buildForecast(i: ForecastIn, s: Scenario): Forecast {
  const months = monthsFrom(i.asOf);
  const pipe = pipeline(i.opps, i.stages, s, months);
  const last = lastActualMonth(i.entries);
  return { scenario: s, lastActual: last, beyond: pipe.beyond,
    months: months.map((month) => {
      const lines = pipe.lines.filter((l) => l.month === month);
      const part = billingPart(i.projects, i.entries, i.person, month,
        last, s);
      const pipeAmt = sum(lines.map((l) => l.weighted));
      const billing = sum(part.lines.map((l) => l.amountFils));
      return { month, pipeAmt, billing, total: pipeAmt + billing, pipe: lines,
        bill: part.lines, unpricedMinutes: part.unpricedMinutes,
        forecastHours: last !== null && month > last,
        overdue: lines.filter((l) => l.overdue).length };
    }) };
}
