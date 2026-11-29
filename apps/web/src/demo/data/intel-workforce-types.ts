import type {
  WfGradeStart,
  WfPerson,
  WfRegulated,
  WfSeed,
} from "@payroll/demo-data";

export type { WfGradeStart, WfPerson, WfRegulated, WfSeed };

/** Workforce intelligence: the people seed and the leave accrual. */
export interface WorkforceData {
  seed: WfSeed;
  /** Whole unused annual days if the last working day were `last`. */
  unusedLeaveDays(personId: string, last: string): number;
}
