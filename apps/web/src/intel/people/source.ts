import {
  AS_OF,
  buildDemoCompany,
  departmentText,
  ESG_LEAVE_DAYS,
  gradeLadder,
  gratuityProvision,
  homeAreaOf,
  REMOTE_DAYS_OF_DEPT,
  RETENTION_SEED,
  type DemoCompany,
  type EsgPerson,
  type RetentionInput,
} from "./data";
import type { DemoData } from "../../demo/data/types";

/**
 * The company behind the people and culture modules. This is the one
 * file of the folder that reads the data package (the boundary test
 * lists it), so screens and rules stay free of it.
 */
let cached: DemoCompany | null = null;
export const company = (): DemoCompany => (cached ??= buildDemoCompany());

export const asOf = (): string => AS_OF;

const monthsBetween = (from: string, to: string): number => {
  const a = new Date(`${from}T00:00:00Z`);
  const b = new Date(`${to}T00:00:00Z`);
  return (b.getUTCFullYear() - a.getUTCFullYear()) * 12 +
    b.getUTCMonth() - a.getUTCMonth();
};

/** Everyone employed on the demo day, as the ESG report reads them. */
export function esgPeople(c: DemoCompany = company()): EsgPerson[] {
  return c.employees.filter((e) => e.leavingDate === null &&
    e.joiningDate <= AS_OF).map((e) => ({ id: e.id, gender: e.gender,
    grade: e.grade, basic: Number(e.basicMonthly) / 100,
    uaeNational: e.workerClass === "uae-national",
    nationality: e.nationality, homeArea: homeAreaOf(e.id),
    remoteDays: REMOTE_DAYS_OF_DEPT[e.departmentId] ?? 0,
    leaveDays: ESG_LEAVE_DAYS.days }));
}

/**
 * Retention inputs for each person, from HR-owned records only: the
 * seeded absence and overtime history (demo inputs), the real pay
 * position in the grade band, and the real closed appraisal ratings.
 */
export function retentionInputs(d: DemoData, c: DemoCompany = company())
  : RetentionInput[] {
  const ladder = gradeLadder(c);
  return c.employees.filter((e) => e.leavingDate === null).map((e) => {
    const seed = RETENTION_SEED[e.id];
    const band = ladder.find((l) => l.grade === e.grade);
    const span = band === undefined ? 0 :
      Number(band.basicMax) - Number(band.basicMin);
    const pos = band === undefined || span <= 0 ? null :
      Math.min(1, Math.max(0, (Number(e.basicMonthly) -
        Number(band.basicMin)) / span));
    const ratings = d.appraisal.history(e.id).flatMap((r) =>
      r.final === null ? [] : [r.final.rating]);
    return { employeeId: e.id, absenceDays: seed?.absenceDays ?? 0,
      absenceDaysBefore: seed?.absenceDaysBefore ?? 0,
      sickDays: seed?.sickDays ?? 0, overtime: seed?.overtime ?? [0, 0, 0],
      payPosition: pos, ratings,
      monthsSinceGradeChange: monthsBetween(seed?.lastGradeChangeOn ??
        e.joiningDate, AS_OF) };
  });
}

/** The end-of-service liability from the engine (read only). */
export function gratuityLiability() {
  const g = gratuityProvision(company());
  return { asOf: g.asOf, basis: g.basis, total: g.total, counts: g.counts,
    display: g.display };
}

export const deptText = (id: string): string => departmentText(id);

/** The job key of a person (the recruiting data matches on it). */
export const jobKeyOf = (id: string): string =>
  company().employees.find((e) => e.id === id)?.jobKey ?? "";
