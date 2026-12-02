import type { ReasonChoice } from "../../demo/hiring-state";

/**
 * The choices a "Request a hire" form cannot go without. A manager
 * picks each one: the form opens with none of them made, so a request
 * is never sent for a role, grade, reason or start date nobody chose.
 * Pure, so the rules are tested without the page.
 */
export type RequiredField = "role" | "grade" | "reason" | "start";

/** Grade 0 is "not chosen"; real grades start at 1. */
export const NOT_GRADE = 0;

export interface Chosen {
  jobKey: string;
  grade: number;
  reason: ReasonChoice;
  /** ISO date; "" when no start date is chosen yet. */
  startIso: string;
}

/** The required fields not yet chosen, in the order the form shows them. */
export function missingFields(x: Chosen): RequiredField[] {
  const out: RequiredField[] = [];
  if (x.jobKey === "") out.push("role");
  if (x.grade === NOT_GRADE) out.push("grade");
  if (x.reason === "") out.push("reason");
  if (x.startIso === "") out.push("start");
  return out;
}

export interface GradeRange {
  gradeMin: number;
  gradeMax: number;
}

/** The grades a role allows; with no role chosen, every grade any role
 * allows, so the grade can still be picked first. */
export function gradeSpan(roles: readonly GradeRange[],
  role: GradeRange | null): { lo: number; hi: number } {
  if (role !== null) return { lo: role.gradeMin, hi: role.gradeMax };
  return { lo: Math.min(...roles.map((r) => r.gradeMin)),
    hi: Math.max(...roles.map((r) => r.gradeMax)) };
}

/** A grade chosen before stays chosen when the role allows it; a grade
 * the new role does not allow is cleared. With no role, it stays. */
export function keptGrade(role: GradeRange | null, grade: number): number {
  if (role === null || grade === NOT_GRADE) return grade;
  return grade >= role.gradeMin && grade <= role.gradeMax ? grade
    : NOT_GRADE;
}
