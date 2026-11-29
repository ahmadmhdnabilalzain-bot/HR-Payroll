import { fils, type Fils } from "@payroll/engine";
import { AS_OF } from "./calendar";
import { BASIC_STEP, GRADE_BASIC } from "./roster-data";
import { personGrade } from "./grades";
import { leaveDaysOf, unusedLeaveAtExit } from "./settlement";
import type { DemoCompany, DemoEmployee, Gender } from "./types";
import { appraisalViews, reportingLineOf } from "./wp2";
import {
  departmentText,
  jobTitleText,
  managerIdFor,
  placeText,
} from "./wp3";

/**
 * Workforce intelligence, the seed (FICTIONAL). One flat record per
 * person on the payroll on the demo date, read by the what-if, the
 * Emiratisation view, the org-merge sandbox and the pay-equity view.
 * Nothing is random: notice days, the skilled flag and the regulated
 * flag are worked out from the grade, so a rename keeps them. These
 * three are invented for the demo and said so on screen.
 */

/** Who the regulator names an authorised individual (demo: grade 8+). */
export type WfRegulated = "authorised" | null;

export interface WfPerson {
  id: string;
  number: string;
  name: string;
  departmentId: string;
  departmentText: string;
  jobKey: string;
  jobTitle: string;
  grade: number;
  /** "5C": the grade and sub-grade the company ladder shows. */
  gradeCode: string;
  location: string;
  locationText: string;
  gender: Gender;
  nationality: string;
  uaeNational: boolean;
  workerClass: DemoEmployee["workerClass"];
  joiningDate: string;
  probationEndDate: string | null;
  basicMonthly: Fils;
  /** Basic pay plus every recurring allowance. */
  monthlyWage: Fils;
  /** Contract notice, within the 30 to 90 days the law allows. */
  contractNoticeDays: number;
  /** The skilled-job flag HR types per person (demo: grade 3 and up). */
  skilled: boolean;
  regulated: WfRegulated;
  /** Latest closed rating (mid-year 2026), 1 to 5, or null. */
  rating: number | null;
  /** Line manager on the live org chart; null for the top. */
  managerId: string | null;
  /** Lowest and middle of the person's grade band (basic pay). */
  bandFloor: Fils;
  bandMid: Fils;
}

export interface WfGradeStart {
  grade: number;
  /** The basic pay a new joiner starts on at this grade (sub-grade A). */
  startBasic: Fils;
}

export interface WfSeed {
  asOf: string;
  people: WfPerson[];
  departments: { id: string; text: string }[];
  grades: WfGradeStart[];
}

const activeOn = (e: DemoEmployee, d: string): boolean =>
  e.joiningDate <= d && (e.leavingDate === null || e.leavingDate >= d);

/** 30 days up to grade 4, 60 for 5 to 7, 90 for the heads. */
export const noticeDaysForGrade = (grade: number): number =>
  grade >= 8 ? 90 : grade >= 5 ? 60 : 30;

export const isSkilledGrade = (grade: number): boolean => grade >= 3;

export const regulatedForGrade = (grade: number): WfRegulated =>
  grade >= 8 ? "authorised" : null;

const money = (v: bigint): Fils => fils(v);

function lineManager(c: DemoCompany, e: DemoEmployee): string | null {
  return reportingLineOf(c, e.id)[0]?.employeeId ??
    managerIdFor(c.employees, e);
}

export function workforceSeed(c: DemoCompany): WfSeed {
  const mid = new Map(appraisalViews(c, { cycleId: "cyc-2026-mid" })
    .map((a) => [a.employeeId, a.rating]));
  const people = c.employees.filter((e) => activeOn(e, AS_OF)).map((e) => {
    const wage = e.allowances.reduce((s, a) => s + BigInt(a.monthly),
      BigInt(e.basicMonthly));
    const floor = GRADE_BASIC[e.grade]!;
    return { id: e.id, number: e.number, name: e.fullName,
      departmentId: e.departmentId,
      departmentText: departmentText(e.departmentId), jobKey: e.jobKey,
      jobTitle: jobTitleText(e.jobKey), grade: e.grade,
      gradeCode: personGrade(c, e.id)!.code, location: e.location,
      locationText: placeText(e.location), gender: e.gender,
      nationality: e.nationality,
      uaeNational: e.nationality === "AE", workerClass: e.workerClass,
      joiningDate: e.joiningDate, probationEndDate: e.probationEndDate,
      basicMonthly: e.basicMonthly, monthlyWage: money(wage),
      contractNoticeDays: noticeDaysForGrade(e.grade),
      skilled: isSkilledGrade(e.grade),
      regulated: regulatedForGrade(e.grade), rating: mid.get(e.id) ?? null,
      managerId: lineManager(c, e), bandFloor: money(floor),
      bandMid: money(floor + BASIC_STEP * 4n) } satisfies WfPerson;
  });
  const grades = Object.keys(GRADE_BASIC).map(Number)
    .sort((a, b) => a - b)
    .map((grade) => ({ grade, startBasic: money(GRADE_BASIC[grade]!) }));
  return { asOf: AS_OF, people,
    departments: c.departments.map((d) => ({ id: d.id,
      text: departmentText(d.id) })), grades };
}

/**
 * Unused annual leave if the person's last working day were `last`:
 * the settlement screen's own accrual (30 days a year, month of leaving
 * by days worked, taken days off), whole days, rounded down.
 */
export function unusedLeaveWholeDays(c: DemoCompany, employeeId: string,
  last: string): number {
  const e = c.employees.find((x) => x.id === employeeId);
  if (e === undefined) return 0;
  const u = unusedLeaveAtExit({ ...e, leavingDate: last },
    c.leaveRequests, 30);
  return Math.floor(leaveDaysOf(u));
}
