import {
  filledSeats, freeSeats, fullSeat, vacantSeats,
} from "@payroll/engine/vacancies";

/**
 * Optional adapter: headcount against the hiring plan, per position.
 * Not wired into any screen yet and changes no figure: it only turns
 * a plan row (approved seats, the FTE of the people in them, the FTE
 * promised to open requests) into open and free seats. Seats are in
 * hundredths of a full-time seat.
 */
export interface PlanRow {
  title: string;
  approvedSeats: number;
  /** FTE of each person in the position, hundredths (100 is full). */
  peopleFteH: readonly number[];
  /** FTE promised to open requisitions and offers, hundredths. */
  committedFteH: number;
}

export interface PlanSummary {
  title: string;
  filled: number;
  vacant: number;
  free: number;
}

export function summarisePlan(rows: readonly PlanRow[],
  onDate: string): PlanSummary[] {
  const seat = fullSeat(onDate);
  return rows.map((r) => {
    const filled = filledSeats(
      r.peopleFteH.reduce((a, b) => a + b, 0), seat);
    const fig = { approved: r.approvedSeats, filled,
      committed: r.committedFteH };
    return { title: r.title, filled, vacant: vacantSeats(fig),
      free: freeSeats(fig) };
  });
}
