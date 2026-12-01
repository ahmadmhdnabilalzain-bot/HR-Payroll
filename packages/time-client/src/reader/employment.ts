/**
 * The employment span of one person, as the reader sync reads it. A
 * punch counts for them only on a Dubai day from the joining date to the
 * last working date, both days included. Days are `YYYY-MM-DD`, so plain
 * string order is calendar order. Pure: no clock.
 */
export interface EmploymentWindow {
  /** The first day of work (the joining date). */
  joiningDate: string;
  /** The last working date, or null while the person is employed. */
  lastWorkingDate: string | null;
}

/** Why a punch day falls outside the span: a stable code. */
export type OutsideEmployment = "before-start-date" |
  "after-last-working-date";

/** The reason for a day outside the span, or null when it is inside. */
export function outsideEmployment(day: string, w: EmploymentWindow)
  : OutsideEmployment | null {
  if (day < w.joiningDate) return "before-start-date";
  if (w.lastWorkingDate !== null && day > w.lastWorkingDate) {
    return "after-last-working-date";
  }
  return null;
}
