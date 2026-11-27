import type {
  AttendanceToday,
  LabourCard,
  PeopleMoment,
  PersonToday,
  ShiftToday,
} from "@payroll/demo-data";

/**
 * The Home priority board's own figures (who is in today, shifts,
 * labour cards, people moments), from the package's home-board
 * selectors. Built in board.ts, which only adapter.ts imports.
 */
export type {
  AttendanceToday,
  LabourCard,
  PeopleMoment,
  PersonToday,
  ShiftToday,
};

export interface BoardData {
  today(): AttendanceToday;
  shifts(): ShiftToday[];
  labourCards(): LabourCard[];
  /** Moments in the coming week, soonest first. */
  moments(): PeopleMoment[];
  /** The next work anniversary after this week, or null. */
  nextAnniversary(): PeopleMoment | null;
}
