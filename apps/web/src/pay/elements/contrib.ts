import {
  daysEmployedIn,
  EngineError,
  fils,
  pct,
  proratedContributions,
  type ContribLine,
  type ContribScheme,
  type ContribValue,
  type PartialCase,
} from "@payroll/engine";
import {
  money,
  text,
  type Explanation,
  type SourceStatus,
} from "../../components/explain/types";
import type { ElPerson } from "./people";
import type { Say, WordKey } from "./words";

/**
 * The contribution lines by days worked, for the page and its drawer.
 * Every figure and every value comes from `proratedContributions`; this
 * file only words them. The person's pension law is not on the demo
 * record, so the page passes the scheme the reader chose.
 */
export const SCHEMES: readonly ContribScheme[] = ["gpssa-dl57",
  "gpssa-law7", "gcc-national"];

export interface Days { daysWorked: number; daysInMonth: number;
  partial: PartialCase }

export interface ContribRow { person: ElPerson; days: Days;
  lines: ContribLine[] }

const onDate = (year: number, month: number): string =>
  `${year}-${String(month).padStart(2, "0")}-01`;

const BASE_KEY = "gpssaContributionSalaryBase";

/** With 'Compute pension' OFF a line is Not computed, as the owner
 * ruled: the salary base is shown as not read, whatever the packs say. */
function gated(l: ContribLine): ContribLine {
  if (!l.computed) return l;
  const label = l.values.find((v) => v.key === BASE_KEY)?.label ??
    "Contribution salary base";
  const values = l.values.map((v) => v.key === BASE_KEY
    ? { ...v, value: null, status: "unsourced" as const, source: null }
    : v);
  return { ...l, computed: false, amount: null, fullMonth: null,
    salary: null, factor: null, steps: [], values,
    reasons: [`${label}: no source in the rule packs while the ` +
      "setting Compute pension is off"] };
}

/** The lines for one person and their days in the month. */
export function linesFor(p: ElPerson, days: Days, scheme: ContribScheme,
  year: number, month: number, computePension = false): ContribLine[] {
  const allowances = fils(p.allowances.reduce((s, a) => s + a.monthly,
    0n));
  const lines = proratedContributions({ scheme,
    onDate: onDate(year, month), basic: p.basic, allowances,
    daysWorked: days.daysWorked, daysInMonth: days.daysInMonth,
    partial: days.partial });
  return computePension ? lines : lines.map(gated);
}

/** Every national employed in the month, with their lines. */
export function contribRows(people: readonly ElPerson[],
  scheme: ContribScheme, year: number, month: number,
  computePension = false): ContribRow[] {
  return people.flatMap((p) => {
    const days = daysEmployedIn(p.joiningDate, p.leavingDate, year, month);
    if (days.daysWorked === 0) return [];
    return [{ person: p, days, lines: linesFor(p, days, scheme, year,
      month, computePension) }];
  });
}

/** A what-if: the person joining on, or leaving on, `date`. */
export function tryRow(p: ElPerson, scheme: ContribScheme, date: string,
  which: "joining" | "leaving", computePension = false): ContribRow | null {
  const [y, m] = [Number(date.slice(0, 4)), Number(date.slice(5, 7))];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  try {
    const days = which === "joining" ? daysEmployedIn(date, null, y, m)
      : daysEmployedIn("1900-01-01", date, y, m);
    return { person: p, days, lines: linesFor(p, days, scheme, y, m,
        computePension) };
  } catch (e) {
    // A date that is not real, or before the rule packs begin.
    if (e instanceof EngineError) return null;
    throw e;
  }
}

const LABEL: readonly [RegExp, WordKey][] = [
  [/ContributionSalaryBase$/, "c.v.base"],
  [/EmployeeBps$/, "c.v.employeeBps"], [/EmployerBps$/, "c.v.employerBps"],
  [/GovSupportBps$/, "c.v.govSupportBps"],
  [/GovSupportBelowFils$/, "c.v.govSupportBelow"],
  [/MinSalaryFils$/, "c.v.min"], [/MaxSalaryFils$/, "c.v.max"],
  [/Method$/, "c.v.method"], [/RoundingMode$/, "c.v.rounding"],
  [/DaysBasis$/, "c.v.daysBasis"],
];

export function valueLabel(say: Say, v: ContribValue): string {
  const hit = LABEL.find(([re]) => re.test(v.key));
  return hit === undefined ? v.label : say(hit[1]);
}

/** A value as text: a rate as a percentage; amounts as AED; words as
 * they are. Null when the value has no source. */
export function valueText(v: ContribValue): string | null {
  if (v.value === null) return null;
  if (v.key.endsWith("Bps")) return pct(Number(v.value));
  if (v.key.endsWith("Fils")) {
    const n = BigInt(v.value);
    return `AED ${(n / 100n).toLocaleString("en-US")}.` +
      String(n % 100n).padStart(2, "0");
  }
  return v.value;
}

export function reasonOf(say: Say, v: ContribValue): string {
  const why: WordKey = v.key === "gpssaContributionSalaryBase"
    ? "c.why.gpssaContributionSalaryBase"
    : v.key === "contribL7JoiningMethod" ? "c.why.contribL7JoiningMethod"
    : v.key.startsWith("contribGcc") ? "c.why.gcc" : "c.why.other";
  return say("c.reason", { label: valueLabel(say, v), why: say(why) });
}

export const statusOf = (v: ContribValue): SourceStatus =>
  v.status === "hypothetical" ? "unsourced" : v.status;

/** The explain drawer for one line. */
export function contribExplanation(say: Say, row: ContribRow,
  line: ContribLine, subject: string, month: string): Explanation {
  const missing = line.values.filter((v) => v.value === null);
  const title = say(`c.side.${line.side}`);
  const steps = line.computed && line.amount !== null ? [
    { text: say("c.x.salary"), value: money(line.salary ?? line.amount) },
    { text: say("c.x.full"), value: money(line.fullMonth ?? line.amount) },
    { text: say("c.x.factor", { num: line.factor?.num ?? 1,
      den: line.factor?.den ?? 1 }), value: money(line.amount) },
  ] : [];
  return {
    id: `contrib:${row.person.id}:${line.side}:${month}`,
    title, subject,
    summary: line.computed ? say("c.x.summary")
      : say("c.x.summaryNc", { n: missing.length }),
    result: { label: title, value: line.computed && line.amount !== null
      ? money(line.amount) : text(say("c.nc")) },
    inputs: [{ label: say("c.x.days"), value: text(say("c.days", {
      n: row.days.daysWorked, d: row.days.daysInMonth })),
    from: say("c.x.from") }],
    rules: line.values.map((v) => ({
      text: `${valueLabel(say, v)}: ${valueText(v) ?? say("c.nc")}`,
      status: statusOf(v), statusLabel: null,
      citation: v.source === null ? null : v.source.note })),
    steps,
    notComputed: missing.map((v) => reasonOf(say, v)),
    scope: say("c.x.scope"),
  };
}
