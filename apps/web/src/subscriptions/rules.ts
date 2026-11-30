import { daysBetween, isValidIsoDate } from "@payroll/engine";
import { whyNotPlace, type LedgerEvent } from "../ledger/state";
import type { Why } from "../ledger/periods";
import { CYCLES, MAX_FILS, MAX_TERM, PLAN_TAX, type Contract, type Plan,
  type SubsState } from "./model";

/** Checks every step passes before it changes anything, pure and shared
 * by the reducer and the screens. */
/* eslint-disable no-control-regex */
const CLEAN = /[\u0000-\u001f\u007f‪-‮⁦-⁩]/g;
export const clean = (t: string, max: number): string =>
  t.replace(CLEAN, " ").trim().slice(0, max);

export const reasonOk = (r: string): boolean => clean(r, 300).length >= 3;

export const whyNotDated = (log: readonly LedgerEvent[], date: string)
  : Why | null => !isValidIsoDate(date) ? "bad-date"
  : whyNotPlace(log, date);

export type ContractWhy = "name" | "plan" | "start" | "term" | "customer";

export function whyNotContract(s: SubsState, plans: readonly Plan[],
  f: { name: string; planId: string; start: string; termMonths: number })
  : ContractWhy | null {
  if (clean(f.name, 200) === "") return "name";
  if (!plans.some((p) => p.id === f.planId)) return "plan";
  if (!isValidIsoDate(f.start)) return "start";
  if (!Number.isSafeInteger(f.termMonths) || f.termMonths < 1 ||
    f.termMonths > MAX_TERM) return "term";
  void s;
  return null;
}

export type PlanWhy = "name" | "cycle" | "price" | "term" | "tax";

export function whyNotPlan(f: Pick<Plan, "name" | "cycle" | "price" |
  "termMonths" | "taxCode">): PlanWhy | null {
  if (clean(f.name, 120) === "") return "name";
  if (!CYCLES.includes(f.cycle)) return "cycle";
  if (!Number.isSafeInteger(f.price) || f.price <= 0 ||
    f.price > MAX_FILS) return "price";
  if (!Number.isSafeInteger(f.termMonths) || f.termMonths < 1 ||
    f.termMonths > MAX_TERM) return "term";
  return PLAN_TAX.includes(f.taxCode) ? null : "tax";
}

export type StepWhy = "state" | "date" | "reason" | "plan" | "same" |
  "before-start" | "term";

/** Why a pause, resume, cancel, change or renewal is refused, or null. */
export function whyNotStep(c: Contract, step: "pause" | "resume" | "cancel" |
  "change" | "renew", date: string): StepWhy | null {
  if (!isValidIsoDate(date)) return "date";
  if (c.state === "cancelled") return "state";
  if (step === "pause" && c.state !== "active") return "state";
  if (step === "resume" && c.state !== "paused") return "state";
  if (step === "change" && c.state !== "active") return "state";
  if (daysBetween(c.start, date) < 0 && step !== "renew") {
    return "before-start";
  }
  return null;
}
