import { daysBetween } from "@payroll/engine";
import type { LeaveRequestInput } from "./views";

export type LeaveFormError = "type" | "start" | "end" | "order";

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** True for a real calendar date written YYYY-MM-DD (no Date used). */
export function isIsoDate(text: string): boolean {
  const m = ISO_DATE.exec(text);
  if (m === null) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1) return false;
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const max = mo === 2 && leap ? 29 : (DAYS[mo - 1] ?? 0);
  return d <= max;
}

/** Problems with the form, field by field; empty means it can be sent. */
export function validateLeave(
  input: LeaveRequestInput,
): LeaveFormError[] {
  const errors: LeaveFormError[] = [];
  if (input.typeId === "") errors.push("type");
  const startOk = isIsoDate(input.startDate);
  const endOk = isIsoDate(input.endDate);
  if (!startOk) errors.push("start");
  if (!endOk) errors.push("end");
  // ISO dates of equal shape compare correctly as plain text.
  if (startOk && endOk && input.endDate < input.startDate) {
    errors.push("order");
  }
  return errors;
}

/**
 * Calendar days from the first to the last, both counted: a display
 * figure only. Null when the dates are not a valid range yet.
 */
export function requestDays(start: string, end: string): number | null {
  if (!isIsoDate(start) || !isIsoDate(end) || end < start) return null;
  return daysBetween(start, end) + 1;
}

/** True when the request is more than the balance left (display only). */
export function isOverBalance(days: number | null,
  available: number | null): boolean {
  return days !== null && available !== null && days > available;
}
