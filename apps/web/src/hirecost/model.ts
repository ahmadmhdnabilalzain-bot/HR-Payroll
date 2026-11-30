import { isFils } from "../payrun/flow/model";

/**
 * Cost of hire, the Emiratisation plan on a requisition and the
 * client's candidate-data retention setting (the state of one module).
 * Money is whole fils in a safe integer (the state is saved as JSON).
 * The client types every amount, the government fees included: the
 * product holds no fee figure and no retention period of its own.
 * Nothing is ever deleted (LEDGER 24ak): a cost record is voided with
 * a reason, a retention action records a decision. Pure.
 */
export const COST_KINDS = ["agency", "advert", "interview", "relocation",
  "visa", "other"] as const;
export type CostKind = (typeof COST_KINDS)[number];
export const isCostKind = (k: unknown): k is CostKind =>
  COST_KINDS.includes(k as CostKind);

export interface Voided { by: string; on: string; reason: string }

export interface CostRec {
  id: string;
  /** The requisition's key (recruiting/reqs.ts). */
  reqKey: string;
  /** The candidate hired, or "" for a cost of the requisition. */
  hire: string;
  kind: CostKind;
  fils: number;
  /** Interview time in minutes (kind "interview" only, else 0). */
  minutes: number;
  /** The company's hourly cost when it was entered (interview only). */
  rateFils: number;
  note: string;
  /** ISO date the cost belongs to. */
  on: string;
  by: string;
  voided: Voided | null;
}

export interface EmirPlan { planned: boolean; reason: string; by: string;
  on: string }

export const DECISIONS = ["reviewed", "erase-request", "keep"] as const;
export type Decision = (typeof DECISIONS)[number];

export interface Review { decision: Decision; reason: string;
  /** The retention date the decision answered. */
  dueOn: string; by: string; on: string }

export interface HcLog { seq: number; what: string; by: string; on: string }

export interface HireCostState {
  records: CostRec[];
  /** The company's own internal hourly cost of interview time. */
  hourlyFils: number | null;
  plans: Record<string, EmirPlan>;
  /** Months to keep candidate data after a requisition closes. */
  retentionMonths: number | null;
  /** The latest decision per candidate. */
  reviews: Record<string, Review>;
  log: HcLog[];
  seq: number;
}
export interface HireCostSlice { hireCost: HireCostState }

export const HIRECOST_INITIAL: HireCostSlice = { hireCost: {
  records: [], hourlyFils: null, plans: {}, retentionMonths: null,
  reviews: {}, log: [], seq: 1 } };

export const MAX_NOTE = 200;
export const MAX_MINUTES = 100_000;
export const MAX_MONTHS = 120;

export type CostWhy = "bad-kind" | "need-req" | "bad-amount" |
  "bad-minutes" | "need-rate" | "bad-date";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Why a cost cannot be added, or null. */
export function whyNotCost(c: { reqKey: string; kind: string;
  fils: number; minutes: number; on: string }, hourly: number | null):
  CostWhy | null {
  if (!isCostKind(c.kind)) return "bad-kind";
  if (c.reqKey === "") return "need-req";
  if (!ISO.test(c.on)) return "bad-date";
  if (c.kind === "interview") {
    if (!Number.isInteger(c.minutes) || c.minutes <= 0 ||
      c.minutes > MAX_MINUTES) return "bad-minutes";
    return hourly === null || hourly <= 0 ? "need-rate" : null;
  }
  return isFils(c.fils) && c.fils > 0 ? null : "bad-amount";
}

/** Interview time at the company's hourly cost, whole fils. */
export const interviewFils = (minutes: number, hourly: number): number =>
  Math.round((minutes * hourly) / 60);

export const live = (r: CostRec): boolean => r.voided === null;

export const sum = (rs: readonly CostRec[]): number =>
  rs.filter(live).reduce((n, r) => n + r.fils, 0);

export type ByKind = Record<CostKind, number>;
export const byKind = (rs: readonly CostRec[]): ByKind => {
  const out = Object.fromEntries(COST_KINDS.map((k) => [k, 0])) as ByKind;
  for (const r of rs.filter(live)) out[r.kind] += r.fils;
  return out;
};

/** Whole fils per hire, rounded half up; null for no hire yet. */
export const perHire = (total: number, hires: number): number | null =>
  hires <= 0 ? null : Math.floor((total * 2 + hires) / (hires * 2));

/** The date `months` months after `iso` (day kept, or the month's end). */
export function addMonths(iso: string, months: number): string {
  const m0 = Number(iso.slice(5, 7)) - 1 + months;
  const y = Number(iso.slice(0, 4)) + Math.floor(m0 / 12);
  const m = ((m0 % 12) + 12) % 12;
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const last = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30,
    31][m] ?? 31;
  const day = Math.min(Number(iso.slice(8, 10)), last);
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(day)
    .padStart(2, "0")}`;
}

export const isMonths = (n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= 1 &&
  n <= MAX_MONTHS;
