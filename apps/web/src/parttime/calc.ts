import {
  hoursRatio,
  partTimeAnnualLeave,
  partTimeGratuity,
  type PartTimeGratuity,
  type PartTimeLeave,
  type WorkerClass,
} from "@payroll/engine";
import type { Fils } from "@payroll/engine";

/**
 * The previews of one person, from the engine's part-time rules. The
 * service is read as ending on the demo's as-of date; the basic on
 * record is read as the full-time basic. A preview changes nothing:
 * it is never written to a payslip or a leave balance. Pure.
 */
export interface Preview {
  share: string;
  leave: PartTimeLeave;
  grat: PartTimeGratuity | null;
}

export interface PreviewIn {
  contract: number;
  week: number;
  joiningDate: string;
  basicMonthly: Fils;
  workerClass: WorkerClass;
  asOf: string;
}

export function previewFor(p: PreviewIn): Preview | null {
  const hours = { contractHoursPerWeek: p.contract,
    fullTimeHoursPerWeek: p.week };
  try {
    const share = hoursRatio(hours).percentage;
    const leave = partTimeAnnualLeave(hours, p.asOf).value;
    let grat: PartTimeGratuity | null = null;
    try {
      grat = partTimeGratuity({ hours, temporaryEmployment: false,
        service: { joiningDate: p.joiningDate, lastWorkingDate: p.asOf,
          unpaidLeaveDays: 0, lastBasicMonthly: p.basicMonthly,
          workerClass: p.workerClass } }).value;
    } catch {
      grat = null;
    }
    return { share, leave, grat };
  } catch {
    return null;
  }
}
