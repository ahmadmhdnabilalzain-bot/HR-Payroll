import type {
  ApprCycleSpec,
  ApprGoal,
  ApprReviewSeed,
} from "@payroll/demo-data";

/**
 * Appraisals as the screens read them: the seeded cycles and reviews,
 * and a person's goals as the rating rules judge them. Built in
 * appraisal.ts, which only adapter.ts imports.
 */
export type { ApprCycleSpec, ApprGoal, ApprReviewSeed };

export interface AppraisalData {
  cycles(): ApprCycleSpec[];
  reviews(cycleId?: string): ApprReviewSeed[];
  /** The person's own goals this year (not the department's). */
  goals(employeeId: string): ApprGoal[];
  /** Reviews of closed cycles, oldest first, for the trend. */
  history(employeeId: string): ApprReviewSeed[];
}
