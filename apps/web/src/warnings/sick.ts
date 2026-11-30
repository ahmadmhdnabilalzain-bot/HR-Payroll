import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { requestRows } from "../demo/time-off";
import { datesOf, isWorkingDay, kindOfType } from "../absence/rules";
import type { SickGround, WarnCase } from "./state";

/**
 * ER case for sick leave and misconduct (DL 33/2021 Art 31(4); ER
 * 1/2022 Art 20, as we read it). HR opens it from a sick absence; the
 * system only keeps the grounds, the evidence and HR's finding. It
 * never decides misconduct and never makes a day unpaid: a day is
 * unpaid for this reason only after HR recorded the finding and signed
 * the case off, and the case was not taken back.
 */
export const GROUNDS: readonly SickGround[] = ["alcohol-drugs",
  "safety-breach"];

/** The official pages of the two texts. */
export const LAW_LINKS = [
  { id: "dl", href: "https://uaelegislation.gov.ae/en/legislations/1541" },
  { id: "er", href: "https://uaelegislation.gov.ae/en/legislations/1547" },
] as const;

/** The month of an ISO date, `YYYY-MM`. */
export const monthOf = (iso: string): string => iso.slice(0, 7);

/** A sick absence HR may raise a case on. */
export interface SickSource {
  /** `rec:<id>` or `req:<id>`. */
  key: string;
  employeeId: string;
  startDate: string;
  endDate: string;
  /** The working days of the span. */
  days: string[];
}

const span = (a: string, b: string): string[] =>
  datesOf(a, b).filter((x) => isWorkingDay(x));

/** Sick absences: records HR made (not taken back) and booked sick
 * leave. Pure, in the order: newest first. */
export function sickSources(d: DemoData, s: DemoState,
  employeeId?: string): SickSource[] {
  const mine = (id: string): boolean => employeeId === undefined ||
    employeeId === id;
  const made = s.absences.filter((r) => r.kind === "sick" && !r.voided &&
    mine(r.employeeId)).map((r): SickSource => ({ key: `rec:${r.id}`,
    employeeId: r.employeeId, startDate: r.startDate, endDate: r.endDate,
    days: span(r.startDate, r.endDate) }));
  const booked = requestRows(d, s).filter((r) => r.state === "booked" &&
    kindOfType(r.leaveTypeId) === "sick" && mine(r.employeeId))
    .map((r): SickSource => ({ key: `req:${r.id}`,
      employeeId: r.employeeId, startDate: r.startDate,
      endDate: r.endDate, days: span(r.startDate, r.endDate) }));
  return [...made, ...booked].filter((x) => x.days.length > 0)
    .sort((a, b) => b.startDate.localeCompare(a.startDate) ||
      a.key.localeCompare(b.key));
}

export const sourceByKey = (d: DemoData, s: DemoState, key: string):
  SickSource | undefined => sickSources(d, s).find((x) => x.key === key);

/** The case already opened on a sick absence, if any (not taken back). */
export const caseOnSource = (s: Pick<DemoState, "warnCases">, key: string):
  WarnCase | undefined => s.warnCases.find((c) => c.sick !== undefined &&
  c.sick.source === key && c.status !== "revoked");

/**
 * The pay effect: the dates of this month's sick days that HR found
 * unpaid for misconduct, in a case that was signed off and not taken
 * back. Empty for every other case and for every open one. The payroll
 * side reads only this; nothing here changes a figure by itself.
 */
export function unpaidSickByMisconduct(s: Pick<DemoState, "warnCases">,
  employeeId: string, month: string): string[] {
  const out = new Set<string>();
  for (const c of s.warnCases) {
    if (c.employeeId !== employeeId || c.status !== "issued" ||
      c.sick?.finding?.unpaid !== true) continue;
    for (const day of c.sick.finding.days) {
      if (monthOf(day) === month) out.add(day);
    }
  }
  return [...out].sort();
}

/** The checklist of a case: what the regulation asks to be held, and
 * whether it is. The statement is held once recorded on the case. */
export interface CheckRow {
  id: "authority" | "awareness" | "statement" | "medical";
  held: boolean;
  /** Needed before HR may find the days unpaid. */
  required: boolean;
}

export function checklistOf(c: WarnCase): CheckRow[] {
  const x = c.sick;
  if (x === undefined) return [];
  return [
    { id: "authority", held: x.authorityReport,
      required: x.ground === "alcohol-drugs" },
    // ER Art 20: the worker's confirmed awareness of the instruction.
    // It belongs to the safety ground only.
    { id: "awareness", held: x.awareness === true,
      required: x.ground === "safety-breach" },
    { id: "statement", held: c.statement !== null, required: true },
    { id: "medical", held: x.medicalReport, required: false },
  ];
}
