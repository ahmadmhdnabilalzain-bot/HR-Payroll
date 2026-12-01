import {
  anniversary,
  daysBetween,
  daysInMonth,
  formatIsoDate,
  parseIsoDate,
} from "./dates";
import { fils, mulDiv, type Fils, type RoundingMode } from "./money";
import { DEWS_PACKS } from "./rules/dews-pack";
import { requireParam, selectPack } from "./rules/select";
import type { RulePack } from "./rules/types";
import { TraceBuilder, traceRule } from "./trace";
import type { Traced, TraceRule } from "./trace-types";

/**
 * DIFC employer contribution to the DEWS plan, and the gratuity for
 * service before 1 February 2020, "as we read it" from the DIFC
 * Employment Law (Articles 65 and 66). Pure and exact, in fils.
 */

export type DewsWorker = "expat" | "uae-national" | "gcc-national";

export interface DewsInput {
  year: number;
  month: number;
  worker: DewsWorker;
  joiningDate: string;
  leavingDate: string | null;
  monthlyBasic: Fils;
  /** Basic plus allowances: the "Monthly Wage". */
  monthlyWage: Fils;
}

export interface DewsResult {
  status: "computed" | "not-computed" | "none-due";
  amount: Fils;
  /** Rate in basis points; null in a month that changes tier. */
  rateBps: bigint | null;
  base: Fils;
  dueBy: string;
  reason: string | null;
}

export const DEWS_NATIONAL_REASON = "UAE and GCC nationals are covered " +
  "by the federal pension fund; a DEWS top-up applies only above a " +
  "threshold and its start date was not found on an official page " +
  "(DIFC Employment Law Art 65(3), 66(7)(c)). Not computed.";

export const DEWS_UNCONFIRMED_REASON = "A DEWS rule value this figure " +
  "uses is not confirmed on an official DIFC page, so it is not " +
  "computed. Not computed.";

/** The pack values a DEWS contribution reads. */
export const DEWS_USED_KEYS: readonly string[] = [
  "dewsFirstTierBps", "dewsLaterTierBps", "dewsFirstTierYears",
  "dewsBasicFloorBps", "dewsDailyDivisor", "dewsDueDay",
  "dewsCommencement", "dewsRoundingMode",
];

/**
 * The first of these keys the pack holds unsourced (or with no value),
 * or null when all are confirmed. An unconfirmed value is never used.
 */
export function unconfirmedUse(pack: RulePack,
  keys: readonly string[]): string | null {
  for (const k of keys) {
    const r = pack.params[k];
    if (r === undefined || r.status === "unsourced"
      || r.value === null) return k;
  }
  return null;
}

const num = (p: { value: unknown }): number => Number(p.value);

const load = (pack: RulePack, key: string) => requireParam(pack, key);

const pick = (onDate: string, pack?: RulePack): RulePack =>
  pack ?? selectPack(DEWS_PACKS, onDate);

function dueByOf(year: number, month: number, day: number): string {
  const y = month === 12 ? year + 1 : year;
  const m = month === 12 ? 1 : month + 1;
  return formatIsoDate({ y, m, d: day });
}

/** Monthly Basic Wage, never below half the Monthly Wage (66(8)(b)). */
export function dewsBasis(basic: Fils, wage: Fils, floorBps: bigint,
  mode: RoundingMode): Fils {
  const floor = mulDiv(wage, floorBps, 10000n, mode);
  return basic < floor ? floor : basic;
}

export function computeDews(input: DewsInput, pack?: RulePack):
  Traced<DewsResult> {
  const first = formatIsoDate({ y: input.year, m: input.month, d: 1 });
  const p = pick(first, pack);
  const t = new TraceBuilder();
  const open = input.worker === "expat" ? unconfirmedUse(p,
    DEWS_USED_KEYS) : null;
  if (open !== null) {
    t.add({ id: "dews.not-computed", label: "DEWS: not computed",
      formula: "not computed", inputs: { value: open,
      reason: DEWS_UNCONFIRMED_REASON }, result: "not computed",
      rules: [] });
    return { value: { status: "not-computed", amount: fils(0n),
      rateBps: null, base: fils(0n), dueBy: "",
      reason: DEWS_UNCONFIRMED_REASON }, trace: t.lines() };
  }
  const dim = daysInMonth(input.year, input.month);
  const last = formatIsoDate({ y: input.year, m: input.month, d: dim });
  const due = dueByOf(input.year, input.month, num(load(p, "dewsDueDay")));
  const zero = { amount: fils(0n), rateBps: null, base: fils(0n),
    dueBy: due };
  if (input.worker !== "expat") {
    t.add({ id: "dews.not-computed", label: "DEWS: not computed",
      formula: "not computed", inputs: { reason: DEWS_NATIONAL_REASON },
      result: "not computed", rules: [] });
    return { value: { ...zero, status: "not-computed",
      reason: DEWS_NATIONAL_REASON }, trace: t.lines() };
  }
  const mode = String(load(p, "dewsRoundingMode").value) as RoundingMode;
  const commence = String(load(p, "dewsCommencement").value);
  const start = input.joiningDate > commence ? input.joiningDate : commence;
  const end = input.leavingDate !== null && input.leavingDate < last
    ? input.leavingDate : last;
  const from = start > first ? start : first;
  if (from > end) {
    t.add({ id: "dews.none", label: "DEWS: nothing due",
      formula: "not employed in the month after the start date",
      inputs: { start, monthStart: first, monthEnd: last }, result: "0",
      rules: [] });
    return { value: { ...zero, status: "none-due", reason: null },
      trace: t.lines() };
  }
  const floorR = load(p, "dewsBasicFloorBps");
  const basis = dewsBasis(input.monthlyBasic, input.monthlyWage,
    BigInt(num(floorR)), mode);
  const days = BigInt(daysBetween(from, end) + 1);
  const partial = days < BigInt(dim);
  const divisor = BigInt(num(load(p, "dewsDailyDivisor")));
  // 66(8)(c): a part month is paid on the daily rate, basic / 365.
  const base = partial ? mulDiv(fils(basis * 12n), days, divisor, mode)
    : basis;
  const lowR = load(p, "dewsFirstTierBps");
  const highR = load(p, "dewsLaterTierBps");
  const yearsR = load(p, "dewsFirstTierYears");
  const turns = anniversary(input.joiningDate, num(yearsR),
    "clamp-to-last-day-of-month");
  // Days of the month on the first tier: up to and including the
  // five-year anniversary (66(8)(c)).
  const lowDays = turns >= last ? dim : turns < first ? 0
    : parseIsoDate(turns).d;
  const lowBps = BigInt(num(lowR));
  const highBps = BigInt(num(highR));
  const blend = BigInt(lowDays) * lowBps + BigInt(dim - lowDays) * highBps;
  const amount = mulDiv(base, blend, BigInt(dim) * 10000n, mode);
  const rateBps = lowDays === dim ? lowBps : lowDays === 0 ? highBps
    : null;
  const rules: TraceRule[] = [floorR, lowR, highR, yearsR,
    load(p, "dewsDailyDivisor"), load(p, "dewsDueDay")].map(traceRule);
  t.add({ id: "dews.base", label: "Monthly Basic Wage for DEWS",
    formula: "basic, at least 50% of the wage; a part month at " +
      "basic x 12 x days / 365", inputs: { basic: String(input.monthlyBasic),
      wage: String(input.monthlyWage), days: String(days),
      partial: String(partial) }, result: String(base), rules });
  t.add({ id: "employer.dews", label: "Employer DEWS contribution",
    formula: "base x (days on 5.83% x 583 + other days x 833) / " +
      "(days in month x 10000)", inputs: { base: String(base),
      firstTierDays: String(lowDays), daysInMonth: String(dim),
      fiveYearDay: turns, dueBy: due }, result: String(amount), rules });
  return { value: { status: "computed", amount, rateBps, base,
    dueBy: due, reason: null }, trace: t.lines() };
}

export interface DifcGratuityInput {
  joiningDate: string;
  terminationDate: string;
  /** At the termination date (66(3)(c)). */
  monthlyBasic: Fils;
  monthlyWage: Fils;
}

export interface DifcGratuityResult {
  amount: Fils;
  priorServiceDays: number;
  capped: boolean;
  reason: string;
}

/** Gratuity for service before the commencement date (66(1)-(3)). */
export function computeDifcGratuity(input: DifcGratuityInput,
  pack?: RulePack): Traced<DifcGratuityResult> {
  const p = pick("2020-02-01", pack);
  const t = new TraceBuilder();
  const mode = String(load(p, "dewsRoundingMode").value) as RoundingMode;
  const commence = String(load(p, "dewsCommencement").value);
  const minYears = num(load(p, "gratuityMinYears"));
  const oneYear = anniversary(input.joiningDate, minYears,
    "clamp-to-last-day-of-month");
  const priorDays = input.joiningDate >= commence ? 0
    : daysBetween(input.joiningDate, commence);
  const none = (reason: string): Traced<DifcGratuityResult> => {
    t.add({ id: "difc.gratuity", label: "DIFC gratuity before 1 Feb 2020",
      formula: reason, inputs: { priorDays: String(priorDays) },
      result: "0", rules: [] });
    return { value: { amount: fils(0n), priorServiceDays: priorDays,
      capped: false, reason }, trace: t.lines() };
  };
  if (priorDays === 0) return none("no service before the commencement " +
    "date");
  if (input.terminationDate < oneYear) return none("less than one year " +
    "of continuous employment");
  const divisor = BigInt(num(load(p, "dewsDailyDivisor")));
  const firstYears = BigInt(num(load(p, "gratuityFirstYears")));
  const firstDays = BigInt(num(load(p, "gratuityFirstDays")));
  const laterDays = BigInt(num(load(p, "gratuityLaterDays")));
  const basis = dewsBasis(input.monthlyBasic, input.monthlyWage,
    BigInt(num(load(p, "gratuityBasicFloorBps"))), mode);
  const annualBasic = fils(basis * 12n);
  const prior = BigInt(priorDays);
  const inFirst = prior < firstYears * divisor ? prior
    : firstYears * divisor;
  const inLater = prior - inFirst;
  // Days of pay: 21 per year of the first five, 30 per later year.
  const payDays = firstDays * inFirst + laterDays * inLater;
  const raw = mulDiv(annualBasic, payDays, divisor * divisor, mode);
  const cap = fils(input.monthlyWage * 12n *
    BigInt(num(load(p, "gratuityCapAnnualWages"))));
  const capped = raw > cap;
  const amount = capped ? cap : raw;
  const rules = ["dewsDailyDivisor", "gratuityFirstDays",
    "gratuityLaterDays", "gratuityFirstYears", "gratuityCapAnnualWages",
    "gratuityMinYears", "gratuityBasicFloorBps",
    "dewsCommencement"].map((k) =>
    traceRule(load(p, k)));
  t.add({ id: "difc.gratuity", label: "DIFC gratuity before 1 Feb 2020",
    formula: "annual basic x (21 x days in the first 5 years + 30 x " +
      "later days) / 365^2, at most 2 x annual wage", inputs: {
      priorDays: String(priorDays), annualBasic: String(annualBasic),
      cap: String(cap), terminationDate: input.terminationDate },
    result: String(amount), rules });
  return { value: { amount, priorServiceDays: priorDays, capped,
    reason: "service before the commencement date" },
  trace: t.lines() };
}
