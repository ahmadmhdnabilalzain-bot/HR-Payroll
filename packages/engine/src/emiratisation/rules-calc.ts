import {
  EMIRATI_RULES,
  emiratiRule,
  ruleHoldsOn,
} from "../rules/emiratisation-rules";

/**
 * The Emiratisation rules as pure functions over plain counts and
 * people (no pack lookup by date, no clock, no I/O). Every figure
 * returns the keys of the rules it rests on, so a screen can print
 * the source, the status and the lawyer flag beside it. A planning
 * estimate: nothing here says a company complies.
 */

export type EmiratiGroup = "emirati" | "gcc" | "other";

/** A fact the company may not have recorded yet. */
export type Tri = "yes" | "no" | "unknown";

export interface PersonFacts {
  id: string;
  group: EmiratiGroup;
  /** Skilled post: null when HR has not recorded it. */
  skilled: boolean | null;
  basicFils: bigint;
  totalFils: bigint;
  permit: Tri;
  /** Paid through the Wages Protection System. */
  wps: Tri;
  pension: Tri;
  joinedOn: string;
}

/** The regime that follows the head-count. "under20": no rule found. */
export type Band = "under20" | "mid" | "large";

export function bandOf(headcount: number): Band {
  const large = Number(emiratiRule("emirati.band50.minHeadcount").value);
  const mid = Number(emiratiRule("emirati.band20.minHeadcount").value);
  if (headcount >= large) return "large";
  return headcount >= mid ? "mid" : "under20";
}

export type TargetAt =
  | { kind: "target"; bps: number; by: string; ruleKeys: string[] }
  | { kind: "none-after-end"; message: string; ruleKeys: string[] }
  | { kind: "no-figure"; message: string; ruleKeys: string[] };

const TARGET_KEY = "emirati.band50.targetBps";
const NO_AFTER = "No official target after 2026. Nothing was found for " +
  "2027, so none is shown and none is carried forward.";
const NO_BEFORE = "Only the figure for the end of 2026 is stated. The " +
  "steps of earlier years are not sourced, so none is shown.";

/** The 50-plus target on a day: 10% by 31 Dec 2026, nothing after. */
export function largeTargetAt(day: string): TargetAt {
  const r = emiratiRule(TARGET_KEY);
  const end = r.effectiveTo ?? "";
  if (day > end) return { kind: "none-after-end", message: NO_AFTER,
    ruleKeys: [TARGET_KEY] };
  if (day.slice(0, 4) < end.slice(0, 4)) return { kind: "no-figure",
    message: NO_BEFORE, ruleKeys: [TARGET_KEY, "emirati.band50.stepBps"] };
  return { kind: "target", bps: Number(r.value), by: end,
    ruleKeys: [TARGET_KEY, "emirati.band50.stepBps"] };
}

/** Required posts, rounded up (the rounding is our convention). */
export function requiredPosts(base: number, bps: number): number {
  if (base <= 0 || bps <= 0) return 0;
  return Math.floor((bps * base + 9999) / 10000);
}

/** Posts still to fill: never negative. */
export function gapOf(base: number, have: number, bps: number): number {
  return Math.max(0, requiredPosts(base, bps) - Math.max(0, have));
}

/**
 * The fewest Emirati hires into skilled posts after which the gap is
 * zero: n = ceil((t x base - have x 10000) / (10000 - t)), t in basis
 * points. A hire adds a post and a national. Null when the target is
 * not a share below 100%.
 */
export function hiresNeeded(base: number, have: number, bps: number):
  number | null {
  if (!Number.isInteger(bps) || bps < 0 || bps >= 10000) return null;
  const b = Math.max(0, base);
  const h = Math.max(0, have);
  const top = bps * b - h * 10000;
  if (top <= 0) return 0;
  return Math.floor((top + (10000 - bps) - 1) / (10000 - bps));
}

const WAGE_KEY = "emirati.minWageFils";

export type WageBasis = "total" | "basic";

/** The AED 6,000 test on one basis; before its start day it is met. */
export function passesWage(p: PersonFacts, day: string,
  basis: WageBasis): boolean {
  const r = emiratiRule(WAGE_KEY);
  if (r.effectiveFrom !== null && day < r.effectiveFrom) return true;
  const pay = basis === "total" ? p.totalFils : p.basicFils;
  return pay >= BigInt(Number(r.value));
}

export interface Counts {
  /** Active people of any nationality in a skilled post. */
  skilledPosts: number;
  /** Active people whose skilled flag is not recorded. */
  skilledUnset: number;
  /** Emiratis in skilled posts, before any other test. */
  emiratiSkilled: number;
  /** Plain: Emirati, skilled, wage met on either basis. */
  plain: number;
  /** Wage met on total pay but not on basic pay: depends on basis. */
  plainBorderline: number;
  /** Wage not met on total pay, so not counted. */
  wageFailed: number;
  /** Strict: plain, and permit, pay and pension all recorded as yes. */
  strict: number;
  /** In the plain count, none a "no", at least one not recorded. */
  strictNotRecorded: number;
  /** GCC nationals: recorded, never counted towards the quota. */
  gcc: number;
}

/** One pass over the active people on a day (they are already active). */
export function countFacts(people: readonly PersonFacts[], day: string):
  Counts {
  const c: Counts = { skilledPosts: 0, skilledUnset: 0, emiratiSkilled: 0,
    plain: 0, plainBorderline: 0, wageFailed: 0, strict: 0,
    strictNotRecorded: 0, gcc: 0 };
  for (const p of people) {
    if (p.group === "gcc") c.gcc += 1;
    if (p.skilled === null) c.skilledUnset += 1;
    if (p.skilled !== true) continue;
    c.skilledPosts += 1;
    if (p.group !== "emirati") continue;
    c.emiratiSkilled += 1;
    if (!passesWage(p, day, "total")) {
      c.wageFailed += 1;
      continue;
    }
    if (!passesWage(p, day, "basic")) c.plainBorderline += 1;
    else c.plain += 1;
    tallyStrict(c, p);
  }
  return c;
}

function tallyStrict(c: Counts, p: PersonFacts): void {
  const states = [p.permit, p.wps, p.pension];
  if (states.every((s) => s === "yes")) c.strict += 1;
  else if (!states.includes("no")) c.strictNotRecorded += 1;
}

export interface Exposure {
  /** Fils a month, for the 50-plus rate. */
  monthlyFils: bigint | null;
  ruleKeys: string[];
}

/** Indicative: unfilled posts times the stated monthly rate. */
export function contributionExposure(gap: number): Exposure {
  const rate = emiratiRule("emirati.contribution.monthlyPerPostFils");
  return { monthlyFils: BigInt(gap) * BigInt(Number(rate.value)),
    ruleKeys: [rate.key, "emirati.contribution.formula",
      "emirati.contribution.indicativeRule"] };
}

export interface LargeEval {
  target: TargetAt;
  base: number;
  /** One result per way of counting: plain and strict. */
  plain: CountView;
  strict: CountView;
}

export interface CountView {
  have: number;
  required: number | null;
  gap: number | null;
  hires: number | null;
  exposure: Exposure | null;
}

function viewOf(base: number, have: number, t: TargetAt): CountView {
  if (t.kind !== "target") return { have, required: null, gap: null,
    hires: null, exposure: null };
  const gap = gapOf(base, have, t.bps);
  return { have, required: requiredPosts(base, t.bps), gap,
    hires: hiresNeeded(base, have, t.bps),
    exposure: contributionExposure(gap) };
}

/** The 50-plus position on a day, from a count. */
export function evalLarge(c: Counts, day: string): LargeEval {
  const target = largeTargetAt(day);
  return { target, base: c.skilledPosts,
    plain: viewOf(c.skilledPosts, c.plain, target),
    strict: viewOf(c.skilledPosts, c.strict, target) };
}

export type MidState = "before-regime" | "appointments" | "maintain" |
  "none-after-end";

export interface MidEval {
  year: number;
  state: MidState;
  /** Appointments the text asks for by the end of the year, cumulative. */
  required: number | null;
  /** Emiratis who joined from 1 Jan 2024 to the day. */
  made: number;
  /** Appointments still to make (never negative). */
  short: number | null;
  /** If "another" means a second national in total, the shortfall. */
  shortIfTotal: number | null;
  exposures: MidExposure[];
  ruleKeys: string[];
}

export interface MidExposure { fils: bigint; from: string; ruleKey: string }

const MID_START = "2024-01-01";

/** The 20-49 regime: incremental appointments, from 2024. */
export function evalMid(emiratis: readonly PersonFacts[], day: string):
  MidEval {
  const year = Number(day.slice(0, 4));
  const joined = emiratis.filter((p) => p.group === "emirati" &&
    p.joinedOn >= MID_START && p.joinedOn <= day);
  const inYear = (y: number): number => joined.filter((p) =>
    p.joinedOn.startsWith(String(y))).length;
  const keys = ["emirati.band20.appointmentsRequired_2024",
    "emirati.band20.appointmentsRequired_2025",
    "emirati.band20.maintainFrom", "emirati.band20.incrementOrAbsolute"];
  const base = { year, made: joined.length, ruleKeys: keys };
  const total = emiratis.filter((p) => p.group === "emirati").length;
  const exposures = midExposures(day, inYear(2024), inYear(2025));
  if (year < 2024) return { ...base, state: "before-regime",
    required: null, short: null, shortIfTotal: null, exposures: [] };
  if (year > 2026) return { ...base, state: "none-after-end",
    required: null, short: null, shortIfTotal: null, exposures };
  const required = year === 2024 ? 1 : 2;
  const state: MidState = year === 2026 ? "maintain" : "appointments";
  return { ...base, state, required,
    short: year === 2026 ? 0 : Math.max(0, required - joined.length),
    shortIfTotal: year === 2026 ? null : Math.max(0, required - total),
    exposures };
}

function midExposures(day: string, in2024: number, in2025: number):
  MidExposure[] {
  const out: MidExposure[] = [];
  for (const [key, missed] of [["emirati.contribution.band20.2025Fils",
    in2024 === 0], ["emirati.contribution.band20.2026Fils",
    in2025 === 0]] as const) {
    const r = emiratiRule(key);
    if (missed && ruleHoldsOn(r, day)) out.push({ ruleKey: key,
      fils: BigInt(Number(r.value)), from: r.effectiveFrom ?? "" });
  }
  return out;
}

/** What changes if headcount drops across the 50 line. */
export function bandShift(headcount: number, leavers: number):
  { from: Band; to: Band } | null {
  const to = bandOf(headcount - leavers);
  const from = bandOf(headcount);
  return from === to ? null : { from, to };
}

export interface GccShare {
  country: string;
  homeEmployerBps: number | null;
  /** min(15%, home share), as Cabinet Resolution 64/2024 Art 2 says. */
  employerBps: number | null;
  /** Home share above the cap: the employee bears the difference. */
  employeeExtraBps: number | null;
  ruleKeys: string[];
}

const HOME = /^emirati\.gcc\.home\.([A-Z]{2})\.employerBps(_\d{4})?$/;

/** The GCC home-scheme employer share on a day, and the UAE cap. */
export function gccShare(country: string, day: string): GccShare {
  const cap = emiratiRule("emirati.gcc.employerShareCapBps");
  const rows = EMIRATI_RULES.filter((r) => {
    const m = HOME.exec(r.key);
    return m !== null && m[1] === country && ruleHoldsOn(r, day);
  });
  const row = rows.find((r) => r.status === "official") ?? rows[0];
  if (row === undefined) return { country, homeEmployerBps: null,
    employerBps: null, employeeExtraBps: null, ruleKeys: [cap.key] };
  const home = Number(row.value);
  const capBps = Number(cap.value);
  return { country, homeEmployerBps: home,
    employerBps: Math.min(home, capBps),
    employeeExtraBps: Math.max(0, home - capBps),
    ruleKeys: [row.key, cap.key, "emirati.gcc.capNetOfSupport"] };
}
