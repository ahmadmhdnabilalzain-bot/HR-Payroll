import {
  outsideEmployment,
  type OutsideEmployment,
} from "@payroll/time-client/reader";
import type { Db } from "../db/db";
import { ApiError } from "../http/errors";
import { dubaiDate } from "./dubai";

/** The plain reason a punch is refused, as a person reads it. */
const REASON: Record<OutsideEmployment, string> = {
  "before-start-date": "before start date",
  "after-last-working-date": "after last working date",
};

/**
 * A punch counts for a person only on a Dubai day from their joining
 * date to their last working date (both included). Throws 422
 * PUNCH_OUTSIDE_EMPLOYMENT with the plain reason otherwise, and 422
 * VALIDATION_FAILED when the person is not on this company's file.
 */
export async function assertInEmployment(tx: Db, companyId: string,
  employeeId: string, at: string | Date): Promise<void> {
  const [w] = await tx.query<{ joining_date: string;
    last_working_date: string | null }>(
    `SELECT joining_date, last_working_date FROM employees
     WHERE company_id = $1 AND id = $2`, [companyId, employeeId]);
  if (w === undefined) {
    throw new ApiError("VALIDATION_FAILED", "no such employee",
      { fields: ["body.employeeId"] });
  }
  const why = outsideEmployment(dubaiDate(new Date(at)), {
    joiningDate: w.joining_date, lastWorkingDate: w.last_working_date });
  if (why !== null) {
    throw new ApiError("PUNCH_OUTSIDE_EMPLOYMENT", REASON[why]);
  }
}
