/**
 * Employee attendance logging (phone and laptop): the sites with coordinates
 * and radii, the company's clock policy, the reason lists, the notice wording,
 * a person's shift on a day, the engine's day sheet for a clocked day and
 * where an extra hour goes in pay. Sample data; the coordinates are example
 * points near each place, not surveyed.
 */
import {
  computeDaySheet,
  loadTimeParams,
  selectPack,
  TIME_PACKS,
  type DaySheet,
  type OvertimeEntry,
} from "@payroll/engine";
import { AS_OF, isWorkingDay, PAY_CALENDAR } from "./calendar";
import { LATE_GRACE_MINUTES, shiftOn } from "./time";
import type { DemoLabelKey } from "./labels-en";
import type { DemoCompany, DemoEmployee } from "./types";
import { placeShort } from "./workforce";

export interface ClockPlace { id: string; name: string; lat: number;
  lng: number; radiusM: number }

/** Example points; the radius is the company's own setting. */
const POINTS: Record<string, [number, number]> = {
  "hq-abu-dhabi": [24.4539, 54.3773],
  "br-khalidiya": [24.4667, 54.3667],
  "br-al-ain": [24.2075, 55.7447],
};

export const CLOCK_RADIUS_M = 150;

export function clockPlaces(): ClockPlace[] {
  return Object.entries(POINTS).map(([id, [lat, lng]]) => ({ id,
    name: placeShort(id), lat, lng, radiusM: CLOCK_RADIUS_M }));
}

/** What the company has set for the clock (a tenant setting). */
export const CLOCK_POLICY = {
  graceMinutes: LATE_GRACE_MINUTES,
  undoSeconds: 120,
  /** The demo clock at the start of the demo's today. */
  demoStart: "07:55",
  /** Off, photo, or photo and location. On for the demo company only. */
  defaultMode: "photo+location" as "off" | "photo" | "photo+location",
  /** A real tenant starts with the photo off; enabling needs a
   * retention period and the notice, and counsel's review. */
  realTenantMode: "off" as "off" | "photo" | "photo+location",
  retentionChoices: [30, 60, 90, 180],
  defaultRetentionDays: 90,
  /** Who besides HR may open the photo; the default is nobody. */
  accessChoices: ["hr", "hr-gm", "hr-manager"] as const,
} as const;

export interface Reason { id: string; label: string }

/** Away from every site: a reason from the list, never typed. */
export const AWAY_REASONS: readonly Reason[] = [
  { id: "client", label: "At a client or partner" },
  { id: "errand", label: "On a company errand" },
  { id: "remote", label: "Working remotely, as agreed" },
  { id: "travel", label: "Travelling for work" },
  { id: "other", label: "Another reason: HR will ask" },
];

/** A photo or place could not be taken: record the attendance anyway. */
export const GAP_REASONS: readonly Reason[] = [
  { id: "no-camera", label: "This device has no camera" },
  { id: "camera-refused", label: "I did not allow the camera" },
  { id: "no-location", label: "The place could not be found" },
  { id: "location-refused", label: "I did not allow location" },
  { id: "not-agreed", label: "I chose not to agree to the photo" },
  { id: "other", label: "Another reason: HR will ask" },
];

/** A day to correct: why it needs fixing, from a list. */
export const FIX_REASONS: readonly Reason[] = [
  { id: "forgot-out", label: "I forgot to log my departure" },
  { id: "forgot-in", label: "I forgot to log my arrival" },
  { id: "device", label: "My phone or the network failed" },
  { id: "site", label: "I was at another site" },
  { id: "other", label: "Another reason: my manager will ask" },
];

export const NOTICE_VERSION = 1;
export const NOTICE_REVIEW = "Provisional wording. Not reviewed by counsel.";

/** Counsel questions to settle before this goes live. */
export const NOTICE_QUESTIONS: readonly string[] = [
  "Is an attendance photo biometric or sensitive personal data?",
  "Does consent hold when the employer requires the photo?",
  "Which retention period fits the purpose?",
];

/** The notice shown at first use. Plain words, no identity claims. */
export function clockNotice(company: string, retentionDays: number,
  mode: "off" | "photo" | "photo+location"): string[] {
  const lines = [
    `${company} records when you start, break and finish work.`,
    "While you are logged as working, a bar says: Time tracking is on. " +
      "You can pause it there at any time.",
  ];
  if (mode !== "off") {
    lines.push("When you log arrival and departure, the front camera takes " +
      "one photo with the time and the site written on it. It is a " +
      "record that a person may look at. It does not prove who you " +
      "are, and no face matching is done.");
  }
  if (mode === "photo+location") {
    lines.push("At the same moment your location is read once, to check " +
      "whether you are at a site. It is never read at any other time.");
  }
  lines.push("Never recorded: screen pictures, keystrokes, or a track of " +
    "where you go.",
  "You see your own records. Your manager sees whether you are in and " +
    "the site's name. HR sees exceptions and, by default, the photo. " +
    "Every look at a photo is logged.",
  `Photos are deleted after ${retentionDays} days. If you decline, you ` +
    "can still log attendance: HR is told why there is no photo.",
  "You may withdraw your agreement at any time on this page. Logging " +
    "attendance never depends on the photo.",
  "It is not used to work out pay by itself: a person reviews it " +
    "before it affects attendance or overtime.");
  return lines;
}

/** Staff who start the demo's today not yet clocked in: the clerk who
 * clocks by phone (the employee persona). */
export const startsNotIn = (e: DemoEmployee): boolean =>
  e.cases.includes("overtime");

export interface ClockShift { shiftId: string; label: string;
  /** The demo label key of the shift's label, when it has one. */
  labelKey?: DemoLabelKey;
  start: number; end: number; breakMinutes: number; working: boolean;
  hours: string }

const timeParams = () => loadTimeParams(selectPack(TIME_PACKS, AS_OF),
  undefined);

/** The shift a person is on that day (the roster; rest days left off). */
export function clockShift(c: DemoCompany, employeeId: string,
  date: string): ClockShift | null {
  const e = c.employees.find((x) => x.id === employeeId);
  if (e === undefined) return null;
  const s = shiftOn(e, date);
  return { shiftId: s.id, label: s.label,
    ...(s.labelKey === undefined ? {} : { labelKey: s.labelKey }),
    start: s.slot.start,
    end: s.slot.end, breakMinutes: s.slot.breakMinutes,
    working: isWorkingDay(date), hours: s.display.hours };
}

/** The engine's day sheet for a clocked day (minutes from midnight). */
export function clockDaySheet(c: DemoCompany, employeeId: string,
  date: string, spans: { start: number; end: number }[],
  open: boolean): DaySheet | null {
  const sh = clockShift(c, employeeId, date);
  if (sh === null) return null;
  return computeDaySheet({ date, kind: sh.working ? "work" : "rest",
    shift: sh.working ? { start: sh.start, end: sh.end,
      breakMinutes: sh.breakMinutes } : null, worked: spans,
    openRecord: open, ramadan: false, leave: "none" }, timeParams());
}

/** `2026-11` style key of the run an extra hour on `date` feeds: the
 * month's own while its cut-off has not passed, else the next. */
export function runFor(date: string, asOf: string = AS_OF): string {
  const month = date.slice(0, 7);
  const closed = month === AS_OF.slice(0, 7) && asOf > PAY_CALENDAR.cutOff;
  if (!closed) return month;
  const [y, m] = month.split("-").map(Number) as [number, number];
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
}

export interface ClockOvertime { entry: OvertimeEntry; run: string }

/** Overtime a clocked day may add, for the run that is still open.
 * It waits for a decision; October's closed run never takes it. */
export function clockOvertime(sheet: DaySheet): ClockOvertime | null {
  if (sheet.overtimeMinutes <= 0) return null;
  return { entry: { date: sheet.date, minutes: sheet.overtimeMinutes,
    nightMinutes: sheet.overtimeNightMinutes }, run: runFor(sheet.date) };
}
