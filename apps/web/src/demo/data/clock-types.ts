import type {
  ClockOvertime,
  ClockPlace,
  ClockShift,
  Reason,
} from "@payroll/demo-data";
import type { DaySheet } from "@payroll/engine";

export type { ClockOvertime, ClockPlace, ClockShift, Reason };

export type CaptureModeSetting = "off" | "photo" | "photo+location";

/** The attendance-logging screens' view of the company (clock.ts). */
export interface ClockData {
  places: ClockPlace[];
  graceMinutes: number;
  undoSeconds: number;
  /** The demo clock at the start of the demo's today, "HH:MM". */
  demoStart: string;
  defaultMode: CaptureModeSetting;
  retentionChoices: number[];
  defaultRetentionDays: number;
  awayReasons: readonly Reason[];
  gapReasons: readonly Reason[];
  fixReasons: readonly Reason[];
  noticeVersion: number;
  noticeReview: string;
  questions: readonly string[];
  notice(retentionDays: number, mode: CaptureModeSetting): string[];
  shift(employeeId: string, date: string): ClockShift | null;
  /** True for staff who start the demo's today with no attendance logged. */
  startsNotIn(employeeId: string): boolean;
  daySheet(employeeId: string, date: string,
    spans: { start: number; end: number }[], open: boolean): DaySheet | null;
  overtime(sheet: DaySheet): ClockOvertime | null;
  runFor(date: string): string;
}
