import type { BooksDraftEvent, BooksEvent } from "../types";
import { INTEGRITY_CODES } from "@payroll/engine";
import { scheduleOf } from "./model";

const FREQ = ["off", "daily", "weekly", "monthly"];

/**
 * Why an integrity step may not be added, or null when it may. The code
 * is stable; words.ts says it in English and Arabic.
 */
export function whyNotIntegrity(log: readonly BooksEvent[],
  e: BooksDraftEvent): string | null {
  if (e.kind === "integrity-schedule") {
    if (!FREQ.includes(e.frequency)) return "bad-frequency";
    return scheduleOf(log) === e.frequency ? "no-change" : null;
  }
  if (e.kind !== "integrity-run") return null;
  if (!/^\d{4}-\d{2}$/.test(e.period)) return "bad-period";
  const sum = INTEGRITY_CODES.reduce((n, c) => n + (e.counts[c] ?? 0), 0);
  if (e.checked < 0 || e.findings < 0 || sum !== e.findings) {
    return "bad-counts";
  }
  return e.ok === (INTEGRITY_CODES.every((c) => (e.counts[c] ?? 0) === 0 ||
    c === "EMPTY_JOURNAL")) ? null : "bad-flag";
}
