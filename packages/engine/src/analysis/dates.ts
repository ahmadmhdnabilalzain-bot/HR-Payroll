import { EngineError } from "../errors";
import {
  addDays, daysInMonth, formatIsoDate, isValidIsoDate, parseIsoDate,
} from "../dates";
import type { DateBucket } from "./types";

const RELATIVE = /^(today|start-of-month|start-of-year|start-of-last-year)$/;
const OFFSET = /^-(\d{1,4})([dm])$/;

/** A filter value that is a real date or a relative word ("-30d"). */
export function isDateValue(value: string): boolean {
  return isValidIsoDate(value) || RELATIVE.test(value) ||
    OFFSET.test(value);
}

/** `n` months before a date; the day is clamped to the month's end. */
function monthsBefore(today: string, n: number): string {
  const { y, m, d } = parseIsoDate(today);
  const index = y * 12 + (m - 1) - n;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  return formatIsoDate({ y: year, m: month,
    d: Math.min(d, daysInMonth(year, month)) });
}

/**
 * A stored date filter value as YYYY-MM-DD. `today` is passed in (the
 * engine never reads a clock). Besides fixed dates a saved report may
 * use "today", "-30d", "-12m", "start-of-month", "start-of-year" and
 * "start-of-last-year" so it stays current.
 */
export function resolveDateValue(value: string, today: string): string {
  if (isValidIsoDate(value)) return value;
  const { y, m } = parseIsoDate(today);
  if (value === "today") return today;
  if (value === "start-of-month") return formatIsoDate({ y, m, d: 1 });
  if (value === "start-of-year") return formatIsoDate({ y, m: 1, d: 1 });
  if (value === "start-of-last-year") {
    return formatIsoDate({ y: y - 1, m: 1, d: 1 });
  }
  const match = OFFSET.exec(value);
  if (match !== null) {
    const n = Number(match[1]);
    return match[2] === "d" ? addDays(today, -n) : monthsBefore(today, n);
  }
  throw new EngineError("ANALYSIS_BAD_DATE_VALUE", "Not a date", { value });
}

/** The bucket a YYYY-MM-DD date falls in: "2026-03", "2026 Q1", "2026". */
export function bucketDate(value: string, bucket: DateBucket): string {
  const year = value.slice(0, 4);
  const month = Number(value.slice(5, 7));
  if (bucket === "year") return year;
  if (bucket === "quarter") return `${year} Q${Math.ceil(month / 3)}`;
  return value.slice(0, 7);
}
