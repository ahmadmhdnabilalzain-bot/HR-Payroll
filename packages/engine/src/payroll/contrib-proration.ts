import { daysInMonth, formatIsoDate, parseIsoDate } from "../dates";
import { EngineError } from "../errors";
import { fils, mulDiv, type Fils, type RoundingMode } from "../money";
import { CONTRIB_PRORATION_PACKS } from "../rules/contrib-proration-pack";
import { GPSSA_PACKS } from "../rules/gpssa-pack";
import { selectPack } from "../rules/select";
import type {
  ParamValue,
  RulePack,
  RuleSource,
  RuleStatus,
} from "../rules/types";

/**
 * Employer and employee contribution lines for a month worked only in
 * part (competitor gap 31). Every value the working reads is listed
 * with its source and status. When one of them has no source in the
 * rule packs (and no explicit override), the line is "Not computed" and
 * says why; no figure is guessed. Under Decree-Law 57/2023 a part of a
 * month counts as a full month, so the "pro-rated" line equals the full
 * month: the engine shows that as the law reads, not a cut by days.
 */
export type ContribScheme = "gpssa-dl57" | "gpssa-law7" | "gcc-national";
export type PartialCase = "none" | "joining" | "leaving";
export type ContribMethod = "full-month" | "none-if-partial" |
  "pro-rata-days";
export type ContribSide = "employee" | "employer";

export interface ContribInput {
  scheme: ContribScheme;
  /** Any date in the month; picks the rule packs. */
  onDate: string;
  basic: Fils;
  /** Every allowance of the month, added. */
  allowances: Fils;
  daysWorked: number;
  daysInMonth: number;
  partial: PartialCase;
}

export interface ContribValue {
  key: string;
  label: string;
  /** null: no source in the packs and no override. */
  value: string | null;
  status: RuleStatus;
  source: RuleSource | null;
  overridden: boolean;
}

export interface ContribStep { text: string; amount: Fils | null }

export interface ContribLine {
  side: ContribSide;
  computed: boolean;
  /** The month's line after the cut; null when not computed. */
  amount: Fils | null;
  /** The same line for a full month; null when not computed. */
  fullMonth: Fils | null;
  salary: Fils | null;
  method: ContribMethod | null;
  factor: { num: number; den: number } | null;
  /** Why the line is not computed; empty when it is. */
  reasons: string[];
  values: ContribValue[];
  steps: ContribStep[];
}

export interface ContribPacks {
  gpssa: readonly RulePack[];
  proration: readonly RulePack[];
}

const DEFAULT_PACKS: ContribPacks = { gpssa: GPSSA_PACKS,
  proration: CONTRIB_PRORATION_PACKS };

type Ov = Readonly<Record<string, ParamValue>> | undefined;

/** Why each unsourced value has no source, in plain words. */
const WHY: Readonly<Record<string, string>> = {
  gpssaContributionSalaryBase: "Decree-Law 57/2023 Art 5(2) says only " +
    "\"the wage determined by the employment contract\": basic, or " +
    "basic plus allowances, is not settled",
  contribL7JoiningMethod: "no text read says how Law 7/1999 treats the " +
    "joining month",
  contribGccMethod: "no text read gives the rule for GCC nationals " +
    "working in the UAE",
  contribGccEmployeeBps: "no text read gives the rule for GCC nationals " +
    "working in the UAE",
  contribGccEmployerBps: "no text read gives the rule for GCC nationals " +
    "working in the UAE",
};

interface Keys { employeeBps: string; employerBps: string;
  govSupportBps: string | null; govSupportBelow: string | null;
  min: string | null; max: string | null; joining: string;
  leaving: string }

const KEYS: Readonly<Record<ContribScheme, Keys>> = {
  "gpssa-dl57": { employeeBps: "gpssaDl57EmployeeBps",
    employerBps: "gpssaDl57EmployerBps",
    govSupportBps: "gpssaDl57GovSupportBps",
    govSupportBelow: "gpssaDl57GovSupportBelowFils",
    min: "gpssaDl57MinSalaryFils", max: "gpssaDl57MaxSalaryFils",
    joining: "contribDl57JoiningMethod",
    leaving: "contribDl57LeavingMethod" },
  "gpssa-law7": { employeeBps: "gpssaL7EmployeeBps",
    employerBps: "gpssaL7EmployerBps",
    govSupportBps: "gpssaL7GovSupportBps", govSupportBelow: null,
    min: "gpssaL7MinSalaryFils", max: "gpssaL7MaxSalaryFils",
    joining: "contribL7JoiningMethod", leaving: "contribL7LeavingMethod" },
  "gcc-national": { employeeBps: "contribGccEmployeeBps",
    employerBps: "contribGccEmployerBps", govSupportBps: null,
    govSupportBelow: null, min: null, max: null,
    joining: "contribGccMethod", leaving: "contribGccMethod" },
};

const LABELS: Readonly<Record<string, string>> = {
  base: "Contribution salary base", employeeBps: "Employee rate",
  employerBps: "Employer rate", govSupportBps: "Government support rate",
  govSupportBelow: "Government support below this salary",
  min: "Lowest contribution salary", max: "Highest contribution salary",
  method: "Partial month method", rounding: "Rounding",
  daysBasis: "How days are counted",
};

/** One value as the packs hold it, an override winning. */
function read(packs: readonly RulePack[], onDate: string, key: string,
  label: string, ov: Ov): ContribValue {
  const pack = selectPack(packs, onDate);
  if (!Object.hasOwn(pack.params, key)) {
    throw new EngineError("MISSING_PARAM", `unknown param ${key}`,
      { key, packId: pack.id, packVersion: pack.version });
  }
  const p = pack.params[key]!;
  const has = ov !== undefined && Object.hasOwn(ov, key);
  const raw = has ? ov[key]! : p.status === "unsourced" ? null : p.value;
  return { key, label, value: raw === null ? null : String(raw),
    status: p.status, source: p.source === null ? null : { ...p.source },
    overridden: has };
}

function checkInput(i: ContribInput): void {
  const ok = Number.isInteger(i.daysInMonth) && i.daysInMonth >= 28 &&
    i.daysInMonth <= 31 && Number.isInteger(i.daysWorked) &&
    i.daysWorked >= 0 && i.daysWorked <= i.daysInMonth;
  if (!ok) {
    throw new EngineError("INVALID_INPUT",
      "days worked must be a whole number from 0 to the days in month",
      { field: "daysWorked", value: `${i.daysWorked}/${i.daysInMonth}` });
  }
  if (i.partial === "none" && i.daysWorked !== i.daysInMonth) {
    throw new EngineError("INVALID_INPUT",
      "a month worked in part must say joining or leaving",
      { field: "partial", value: i.partial });
  }
}

const big = (v: ContribValue): bigint => BigInt(v.value ?? "0");

function methodOf(v: ContribValue): ContribMethod {
  const ok = ["full-month", "none-if-partial", "pro-rata-days"];
  if (v.value === null || !ok.includes(v.value)) {
    throw new EngineError("INVALID_PARAM", `param ${v.key} is not a ` +
      "partial month method", { key: v.key, value: String(v.value) });
  }
  return v.value as ContribMethod;
}

function factorOf(m: ContribMethod, i: ContribInput): { num: number;
  den: number } {
  if (i.partial === "none" || m === "full-month") return { num: 1, den: 1 };
  if (m === "none-if-partial") return { num: 0, den: 1 };
  return { num: i.daysWorked, den: i.daysInMonth };
}

interface Picked { base: ContribValue; rate: ContribValue;
  support: ContribValue[]; limits: ContribValue[];
  method: ContribValue | null; rounding: ContribValue;
  daysBasis: ContribValue | null }

function pick(i: ContribInput, side: ContribSide, ov: Ov,
  packs: ContribPacks): Picked {
  const k = KEYS[i.scheme];
  const g = (key: string, l: string) => read(packs.gpssa, i.onDate, key,
    LABELS[l] ?? l, ov);
  const r = (key: string, l: string) => read(packs.proration, i.onDate,
    key, LABELS[l] ?? l, ov);
  const fromPack = (key: string, l: string) =>
    key.startsWith("contrib") ? r(key, l) : g(key, l);
  const rate = fromPack(side === "employee" ? k.employeeBps
    : k.employerBps, side === "employee" ? "employeeBps" : "employerBps");
  const support = side === "employee" ? [] : [
    ...(k.govSupportBps === null ? [] : [g(k.govSupportBps,
      "govSupportBps")]),
    ...(k.govSupportBelow === null ? [] : [g(k.govSupportBelow,
      "govSupportBelow")])];
  const limits = [...(k.min === null ? [] : [g(k.min, "min")]),
    ...(k.max === null ? [] : [g(k.max, "max")])];
  const method = i.partial === "none" ? null
    : r(i.partial === "joining" ? k.joining : k.leaving, "method");
  const daysBasis = method !== null && method.value === "pro-rata-days"
    ? r("contribDaysBasis", "daysBasis") : null;
  return { base: g("gpssaContributionSalaryBase", "base"), rate, support,
    limits, method, rounding: g("gpssaRoundingMode", "rounding"),
    daysBasis };
}

function salaryOf(i: ContribInput, p: Picked): Fils {
  if (p.base.value !== "basic" && p.base.value !== "wage") {
    throw new EngineError("INVALID_PARAM",
      "the salary base must be basic or wage",
      { key: p.base.key, value: String(p.base.value) });
  }
  const raw = p.base.value === "basic" ? i.basic
    : fils(i.basic + i.allowances);
  const [min, max] = [p.limits.find((v) => v.key.endsWith("MinSalaryFils")),
    p.limits.find((v) => v.key.endsWith("MaxSalaryFils"))];
  if (min !== undefined && raw < big(min)) return fils(big(min));
  if (max !== undefined && raw > big(max)) return fils(big(max));
  return raw;
}

function fullOf(salary: Fils, p: Picked, side: ContribSide,
  mode: RoundingMode): { full: Fils; steps: ContribStep[] } {
  const rate = big(p.rate);
  const pct = (bps: bigint) => mulDiv(salary, bps, 10000n, mode);
  if (side === "employee") {
    const full = pct(rate);
    return { full, steps: [{ text: `Salary x ${rate} / 10000`,
      amount: full }] };
  }
  const [bps, below] = [p.support.find((v) => v.key.endsWith("SupportBps")),
    p.support.find((v) => v.key.endsWith("BelowFils"))];
  const supported = bps !== undefined &&
    (below === undefined || salary < big(below));
  const gross = pct(rate);
  const full = supported ? pct(rate - big(bps)) : gross;
  return { full, steps: [
    { text: `Employer share: salary x ${rate} / 10000`, amount: gross },
    { text: supported ? "Less the government support share"
      : "No government support at this salary", amount: full }] };
}

function lineFor(i: ContribInput, side: ContribSide, ov: Ov,
  packs: ContribPacks): ContribLine {
  const p = pick(i, side, ov, packs);
  const values = [p.base, p.rate, ...p.support, ...p.limits,
    ...(p.method === null ? [] : [p.method]),
    ...(p.daysBasis === null ? [] : [p.daysBasis]), p.rounding];
  const missing = values.filter((v) => v.value === null);
  if (missing.length > 0) {
    return { side, computed: false, amount: null, fullMonth: null,
      salary: null, method: null, factor: null,
      reasons: missing.map((v) => `${v.label}: no source in the rule ` +
        `packs (${WHY[v.key] ?? "not read"})`),
      values, steps: [] };
  }
  const mode = p.rounding.value as RoundingMode;
  const salary = salaryOf(i, p);
  const { full, steps } = fullOf(salary, p, side, mode);
  const method = p.method === null ? null : methodOf(p.method);
  const factor = factorOf(method ?? "full-month", i);
  const amount = mulDiv(full, BigInt(factor.num), BigInt(factor.den), mode);
  return { side, computed: true, amount, fullMonth: full, salary, method,
    factor, reasons: [], values, steps: [
      { text: "Contribution salary", amount: salary }, ...steps,
      { text: `Partial month: x ${factor.num} / ${factor.den} (` +
        `${method ?? "whole month worked"})`, amount }] };
}

/** The employee and the employer line, in that order. */
export function proratedContributions(input: ContribInput,
  overrides?: Readonly<Record<string, ParamValue>>,
  packs: ContribPacks = DEFAULT_PACKS): ContribLine[] {
  checkInput(input);
  return (["employee", "employer"] as const).map((side) =>
    lineFor(input, side, overrides, packs));
}

/** Calendar days of `year`-`month` a person was employed, and which
 * end of the month is partial ("none" for a whole month). */
export function daysEmployedIn(joining: string, leaving: string | null,
  year: number, month: number): { daysWorked: number;
  daysInMonth: number; partial: PartialCase } {
  parseIsoDate(joining, "joiningDate");
  if (leaving !== null) parseIsoDate(leaving, "leavingDate");
  const n = daysInMonth(year, month);
  const first = formatIsoDate({ y: year, m: month, d: 1 });
  const last = formatIsoDate({ y: year, m: month, d: n });
  if (joining > last || (leaving !== null && leaving < first)) {
    return { daysWorked: 0, daysInMonth: n, partial: "none" };
  }
  const from = joining > first ? parseIsoDate(joining).d : 1;
  const to = leaving !== null && leaving < last ? parseIsoDate(leaving).d
    : n;
  const partial: PartialCase = from > 1 ? "joining" : to < n ? "leaving"
    : "none";
  return { daysWorked: to - from + 1, daysInMonth: n, partial };
}
