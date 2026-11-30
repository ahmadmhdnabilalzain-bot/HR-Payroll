import { addDays } from "../dates";
import { EngineError } from "../errors";
import { GRATUITY_PACKS } from "../rules/gratuity-pack";
import { requireParam, selectPack } from "../rules/select";
import { traceRule } from "../trace";
import type { TraceLine, TraceRule } from "../trace-types";
import {
  periodEnd,
  provisionTargets,
  type AccrualFlag,
  type AccrualMethod,
  type AccrualPerson,
  type PersonTarget,
} from "./accrual";
import { checkBalanced } from "./journal";
import type { LedgerFils } from "./money";
import {
  evaluateRule,
  type PostingGroup,
  type PostingRule,
  type RuleLineOut,
} from "./rules";

/**
 * The gratuity accrual of one signed-off pay run (LEDGER 24da row 24).
 * Pure: the people, the run's month and the keys already posted go in;
 * each person's movement for the month, one balanced journal and a
 * trace come out. The month's charge is the computed entitlement at
 * the month end less the one at the month before's end (or the opening
 * the caller supplies, when earlier runs were posted): the engine's own
 * `calculateGratuity` through `provisionTargets`, never a new formula.
 * Idempotent per run: the key is `gratuity-accrual:<runId>`, and a run
 * whose key is already posted gives no journal.
 */
export const GRATUITY_ACCRUAL_RULE: PostingRule = { id: "gratuity-accrual",
  version: 1, event: "accrual-run", series: "GA",
  effectiveFrom: "2000-01-01", lines: [
    { account: "5210", side: "debit", term: "accrual.gratuity-up",
      dimension: "department" },
    { account: "2210", side: "credit", term: "accrual.gratuity-up",
      dimension: "none" },
    { account: "2210", side: "debit", term: "accrual.gratuity-down",
      dimension: "none" },
    { account: "5210", side: "credit", term: "accrual.gratuity-down",
      dimension: "department" },
  ] };

export interface GratuityAccrualInput {
  runId: string;
  /** "YYYY-MM": the month the run pays. */
  period: string;
  people: readonly AccrualPerson[];
  method: AccrualMethod;
  /** Each person's balance before this run; computed when left out. */
  opening?: ReadonlyMap<string, bigint>;
  /** Idempotency keys already posted (any run). */
  posted: readonly string[];
}

export interface PersonAccrual {
  ref: string;
  department: string | null;
  opening: bigint;
  closing: bigint;
  /** Closing less opening: above zero a charge, below a release. */
  movement: bigint;
  outcome: PersonTarget["outcome"];
}

export type AccrualSkip = "already-posted" | "no-movement" | null;

export interface GratuityAccrual {
  key: string;
  runId: string;
  period: string;
  asOf: string;
  openingAsOf: string | null;
  people: PersonAccrual[];
  up: bigint;
  down: bigint;
  closingTotal: bigint;
  flags: AccrualFlag[];
  /** Null when skipped: the reason is in `skipped`. */
  journal: { lines: RuleLineOut[]; total: LedgerFils } | null;
  skipped: AccrualSkip;
  trace: TraceLine[];
}

export const accrualKeyOf = (runId: string): string =>
  `gratuity-accrual:${runId}`;

const pos = (n: bigint): bigint => (n > 0n ? n : 0n);

/** The pack parameters every figure here rests on, for the trace. */
export function accrualRules(asOf: string): TraceRule[] {
  const pack = selectPack(GRATUITY_PACKS, asOf);
  return ["dailyWageDivisor", "tier1DaysPerYear", "tier1Years",
    "tier2DaysPerYear", "minServiceYears", "partYearProRata",
    "capYearsOfWage", "roundingMode"]
    .map((k) => traceRule(requireParam(pack, k)));
}

function openingOf(input: GratuityAccrualInput, prevEnd: string)
  : ReadonlyMap<string, bigint> {
  if (input.opening !== undefined) return input.opening;
  const t = provisionTargets(input.people, prevEnd, input.method);
  return new Map(t.people.map((p) => [p.ref, p.gratuity]));
}

function peopleOf(targets: readonly PersonTarget[],
  opening: ReadonlyMap<string, bigint>): PersonAccrual[] {
  return targets.map((t) => {
    const o = opening.get(t.ref) ?? 0n;
    return { ref: t.ref, department: t.department, opening: o,
      closing: t.gratuity, movement: t.gratuity - o, outcome: t.outcome };
  });
}

/** By department: what goes up and what comes down, never netted. */
export function accrualGroups(people: readonly PersonAccrual[])
  : PostingGroup[] {
  const by = new Map<string | null, PostingGroup>();
  for (const p of people) {
    const g = by.get(p.department) ?? { department: p.department,
      headcount: 0, terms: {} };
    const t = { ...g.terms };
    t["accrual.gratuity-up"] = (t["accrual.gratuity-up"] ?? 0n) +
      pos(p.movement);
    t["accrual.gratuity-down"] = (t["accrual.gratuity-down"] ?? 0n) +
      pos(-p.movement);
    by.set(p.department, { ...g, headcount: g.headcount + 1, terms: t });
  }
  return [...by.values()];
}

function journalOf(people: readonly PersonAccrual[])
  : { lines: RuleLineOut[]; total: LedgerFils } {
  const ev = evaluateRule(GRATUITY_ACCRUAL_RULE, { event: "accrual-run",
    groups: accrualGroups(people) });
  if (!ev.ok) {
    throw new EngineError("JOURNAL_UNBALANCED",
      `The gratuity accrual did not post: ${ev.code}`,
      { code: ev.code, detail: ev.detail });
  }
  return { lines: ev.lines, total: checkBalanced(ev.lines) };
}

function traceOf(a: Omit<GratuityAccrual, "trace">): TraceLine[] {
  const rules = accrualRules(a.asOf);
  const rows: TraceLine[] = a.people.map((p) => ({
    id: `accrual.${p.ref}`, label: `Gratuity accrual for ${p.ref}`,
    formula: "entitlement at asOf (calculateGratuity, last working day " +
      "= asOf) less the opening balance",
    inputs: { opening: String(p.opening), closing: String(p.closing),
      outcome: p.outcome, department: p.department ?? "company" },
    result: String(p.movement), rules }));
  rows.push({ id: "accrual.total", label: "Gratuity accrual for the run",
    formula: "sum of the charges (5210 debit, 2210 credit) and of the " +
      "releases (2210 debit, 5210 credit), by department; departments " +
      "under three people post as the company",
    inputs: { key: a.key, period: a.period, asOf: a.asOf,
      openingAsOf: a.openingAsOf ?? "supplied", up: String(a.up),
      down: String(a.down), skipped: a.skipped ?? "no" },
    result: a.journal === null ? "0" : String(a.journal.total), rules });
  return rows;
}

/** The gratuity accrual of one signed-off run, journal and trace. */
export function gratuityAccrualForRun(input: GratuityAccrualInput)
  : GratuityAccrual {
  if (!/^\d{4}-\d{2}$/.test(input.period)) {
    throw new EngineError("INVALID_DATE", "The period is YYYY-MM",
      { value: input.period });
  }
  const asOf = periodEnd(input.period);
  const prevEnd = addDays(`${input.period}-01`, -1);
  const key = accrualKeyOf(input.runId);
  const targets = provisionTargets(input.people, asOf, input.method);
  const people = peopleOf(targets.people, openingOf(input, prevEnd));
  const up = people.reduce((n, p) => n + pos(p.movement), 0n);
  const down = people.reduce((n, p) => n + pos(-p.movement), 0n);
  const skipped: AccrualSkip = input.posted.includes(key)
    ? "already-posted" : up === 0n && down === 0n ? "no-movement" : null;
  const base = { key, runId: input.runId, period: input.period, asOf,
    openingAsOf: input.opening === undefined ? prevEnd : null, people,
    up, down, flags: targets.flags, skipped,
    closingTotal: people.reduce((n, p) => n + p.closing, 0n),
    journal: skipped === null ? journalOf(people) : null };
  return { ...base, trace: traceOf(base) };
}

/** The total of a journal's lines on one account (debit less credit). */
export const accountNet = (lines: readonly RuleLineOut[], code: string)
  : bigint => lines.filter((l) => l.accountCode === code)
  .reduce((n, l) => n + l.debit - l.credit, 0n);
