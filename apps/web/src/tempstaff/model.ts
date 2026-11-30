import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { addDays } from "./dates";
import { invoiceWorking, lineFils, type InvoiceWorking,
  type SheetLine } from "./hours";
import type { Agency, TempSlice } from "./state";

/**
 * The rules of temp staffing, plain functions. The licence check
 * itself is the CLIENT's: the app holds the number and the day it was
 * checked, and refuses to schedule against an agency whose check is
 * not recorded or whose review date has passed. It says nothing about
 * any authority.
 */
export type Unusable = "no-check" | "review-passed" | "suspended";

export interface Usable { ok: boolean; why: Unusable | null }

/** May a temp of this agency be scheduled on `date`? */
export function agencyUsable(a: Agency, date: string): Usable {
  if (a.status === "suspended") return { ok: false, why: "suspended" };
  if (a.checkedOn === null || a.reviewOn === null) {
    return { ok: false, why: "no-check" };
  }
  if (date > a.reviewOn) return { ok: false, why: "review-passed" };
  return { ok: true, why: null };
}

/** The working of an invoice check: the signed sheets of an agency in
 * a period (first week to last week), at the rates frozen when each
 * sheet was signed off. */
export function workingFor(s: TempSlice, agencyId: string, from: string,
  to: string, invoice: number | null): InvoiceWorking {
  const inPeriod = s.tmpSheets.filter((x) => x.agencyId === agencyId &&
    from <= x.weekStart && x.weekStart <= to);
  const lines: SheetLine[] = inPeriod.flatMap((x) => {
    if (x.status !== "signed" || x.rateFils === null) return [];
    const fils = lineFils(x.minutes, x.rateFils);
    return [{ sheetId: x.id, ref: x.ref, workerId: x.workerId,
      weekStart: x.weekStart, minutes: x.minutes, rateFils: x.rateFils,
      fils }];
  });
  return invoiceWorking(lines, invoice,
    inPeriod.filter((x) => x.status === "submitted").length,
    inPeriod.filter((x) => x.status === "declined").length);
}

/** The last day covered by a period ending with week `to`. */
export const lastDay = (to: string): string => addDays(to, 6);

/* ------------------------------ seats ------------------------------- */

type Seat = Pick<DemoState, "role" | "readOnly">;

/** HR and the General manager see and act on everything. */
export const isHrSeat = (s: Seat): boolean =>
  s.role === "hr" || s.role === "gm";
/** Acts: HR and the General manager, unless the board is read only. */
export const mayAct = (s: Seat): boolean => isHrSeat(s) && !s.readOnly;
/** A manager schedules and enters hours for their own site. */
export const isManagerSeat = (s: Seat): boolean => s.role === "manager";
export const mayEnter = (s: Seat): boolean =>
  (isHrSeat(s) || isManagerSeat(s)) && !s.readOnly;
/** Rates and totals: the IT manager and a manager never see them. */
export const seesPay = (s: Seat): boolean => isHrSeat(s);
/** Timesheets: not the IT manager, not an employee. */
export const seesSheets = (s: Seat): boolean =>
  isHrSeat(s) || isManagerSeat(s);
/** Agencies: the licence record names no pay. */
export const seesAgencies = (s: Seat): boolean => s.role !== "employee";
export const seesSchedule = (s: Seat): boolean => s.role !== "employee";

/** The site a manager runs: the branch they manage, else the branch
 * their own location is. HR and the General manager have no one site. */
export function siteOfSeat(d: DemoData, s: DemoState): string | null {
  if (s.role !== "manager") return null;
  const me = personFor(d, s.role);
  const own = d.shifts.branches.find((b) => b.managerId === me);
  if (own !== undefined) return own.id;
  const loc = d.shifts.employees.get(me)?.location;
  return d.shifts.branches.find((b) => b.location === loc)?.id ?? "hq";
}

/** The sites a seat may see: all for HR, GM and IT; the own site for a
 * manager. */
export function sitesFor(d: DemoData, s: DemoState): string[] {
  const mine = siteOfSeat(d, s);
  return mine === null ? d.shifts.branches.map((b) => b.id) : [mine];
}
