import { addDays, parseIsoDate } from "../dates";
import { EngineError } from "../errors";

/**
 * Period placement (spec 3.3, the lock matrix). Pure: the caller says
 * what each month's status is. A month with no stored status is open;
 * that default is the caller's, stated in the API.
 */
export type PeriodStatus = "open" | "soft-closed" | "closed";

/** What is being posted: a signed-off event, a person's entry or a reversal. */
export type PlacementKind = "system" | "manual" | "reversal";

/** Asia/Dubai is UTC+4 all year (no daylight saving). */
const DUBAI_OFFSET_HOURS = 4;

const INSTANT = /^(\d{4}-\d{2}-\d{2})T(\d{2}):\d{2}:\d{2}(?:\.\d+)?Z$/;

/**
 * The Asia/Dubai calendar date of a UTC instant ("...Z"). A month end
 * near midnight Dubai time falls on the Dubai date, not the UTC one.
 */
export function dubaiDate(instant: string): string {
  const m = INSTANT.exec(instant);
  if (m === null) {
    throw new EngineError("INVALID_INSTANT",
      "Not an ISO 8601 UTC instant", { value: instant });
  }
  const date = m[1]!;
  parseIsoDate(date);
  return Number(m[2]) + DUBAI_OFFSET_HOURS >= 24 ? addDays(date, 1) : date;
}

/** "YYYY-MM" of a "YYYY-MM-DD" date. */
export function periodOf(date: string): string {
  parseIsoDate(date);
  return date.slice(0, 7);
}

/** The month after "YYYY-MM", as "YYYY-MM". */
export function nextPeriod(key: string): string {
  const y = Number(key.slice(0, 4));
  const m = Number(key.slice(5, 7));
  return m === 12 ? `${String(y + 1).padStart(4, "0")}-01`
    : `${key.slice(0, 5)}${String(m + 1).padStart(2, "0")}`;
}

/** How far ahead an event looks for an open month before it waits. */
export const PLACEMENT_HORIZON_MONTHS = 36;

export interface PlacementInput {
  kind: PlacementKind;
  /**
   * The event date (system, manual) or, for a reversal, the posting
   * date of the journal being reversed ("YYYY-MM-DD").
   */
  date: string;
  statusOf: (period: string) => PeriodStatus;
  /** A signed-off, unexpired lock exception names this posting. */
  hasException: boolean;
  /** The poster holds the close-period grant. */
  closePeriodHolder: boolean;
}

export interface Placement {
  postingDate: string;
  /** "YYYY-MM" the event belonged to, when it moved; else null. */
  originalPeriod: string | null;
}

function nextOpen(input: PlacementInput): Placement {
  const original = periodOf(input.date);
  let p = original;
  for (let i = 0; i < PLACEMENT_HORIZON_MONTHS; i += 1) {
    p = nextPeriod(p);
    if (input.statusOf(p) === "open") {
      return { postingDate: `${p}-01`, originalPeriod: original };
    }
  }
  throw new EngineError("NO_OPEN_PERIOD",
    "No open period to post into; the event waits as an exception",
    { period: original });
}

/**
 * Where a posting lands, by the lock matrix:
 *
 * | Case               | open  | soft-closed        | closed         |
 * | system, late event | date  | next open, tagged  | next open, tagged |
 * | manual journal     | date  | close-period only  | exception only |
 * | reversal           | date  | next open, tagged  | next open, tagged |
 *
 * A signed-off lock exception that names a manual journal or a
 * reversal lets it post on its own date in a locked month. If no
 * later month is open, nothing posts (`NO_OPEN_PERIOD`).
 */
export function placePosting(input: PlacementInput): Placement {
  const status = input.statusOf(periodOf(input.date));
  const here: Placement = { postingDate: input.date, originalPeriod: null };
  if (status === "open") return here;
  if (input.kind === "system") return nextOpen(input);
  if (input.hasException) return here;
  if (input.kind === "reversal") return nextOpen(input);
  if (status === "soft-closed" && input.closePeriodHolder) return here;
  throw new EngineError(
    status === "closed" ? "PERIOD_CLOSED" : "PERIOD_SOFT_CLOSED",
    status === "closed"
      ? "The period is closed: only a lock exception can post into it"
      : "The period is soft-closed: only a close-period holder can post",
    { period: periodOf(input.date) });
}

/** The status moves the lock allows (`closed` is final). */
export const PERIOD_MOVES: Readonly<Record<PeriodStatus,
  readonly PeriodStatus[]>> = {
  open: ["soft-closed"],
  "soft-closed": ["open", "closed"],
  closed: [],
};

export const canMovePeriod = (from: PeriodStatus, to: PeriodStatus) =>
  PERIOD_MOVES[from].includes(to);
