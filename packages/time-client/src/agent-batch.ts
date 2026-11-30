import {
  BATCH_MAX_MINUTES,
  tokenStatus,
  type AgentErrorCode,
  type AgentMessage,
  type ConsentRow,
} from "./agent-protocol";

type Batch = Extract<AgentMessage, { type: "minutes" }>;

/** What a batch is checked against: the remote attendance record, its
 * pauses, the consent and the minutes already stored. */
export interface BatchTerms {
  latest: ConsentRow | null;
  noticeVersion: number;
  categories: boolean;
  /** The caller's own open or closed remote record, or null. */
  record: { id: string; clockIn: string; clockOut: string | null;
    boundMinutes: number } | null;
  pauses: readonly { start: string; end: string | null }[];
  /** Minutes already stored for this person (ISO strings). */
  stored: ReadonlySet<string>;
}

export type BatchResult =
  | { ok: true; accepted: number; duplicates: number }
  | { ok: false; code: AgentErrorCode; index?: number };

const MIN = 60_000;
const WHOLE = /T\d{2}:\d{2}:00(\.0+)?Z$/;

/** Whole minute, in UTC, with seconds zero. */
export const isWholeMinute = (at: string): boolean =>
  WHOLE.test(at) && !Number.isNaN(Date.parse(at));

function shapeError(b: Batch, categories: boolean): BatchResult | null {
  if (b.minutes.length === 0) return { ok: false, code: "BATCH_EMPTY" };
  if (b.minutes.length > BATCH_MAX_MINUTES) {
    return { ok: false, code: "BATCH_TOO_LARGE" };
  }
  let last = -Infinity;
  for (const [i, m] of b.minutes.entries()) {
    if (!isWholeMinute(m.at)) {
      return { ok: false, code: "MINUTE_NOT_WHOLE", index: i };
    }
    const t = Date.parse(m.at);
    if (t === last) {
      return { ok: false, code: "BATCH_DUPLICATE_MINUTE", index: i };
    }
    if (t < last) return { ok: false, code: "BATCH_NOT_IN_ORDER", index: i };
    last = t;
    if (!categories && m.category !== null) {
      return { ok: false, code: "CATEGORY_NOT_COLLECTED", index: i };
    }
  }
  return null;
}

function timeError(b: Batch, r: NonNullable<BatchTerms["record"]>,
  pauses: BatchTerms["pauses"]): BatchResult | null {
  const lo = Date.parse(r.clockIn);
  const hi = Math.min(r.clockOut === null ? Infinity
    : Date.parse(r.clockOut), lo + r.boundMinutes * MIN);
  for (const [i, m] of b.minutes.entries()) {
    const t = Date.parse(m.at);
    if (t < lo || t >= hi) {
      return { ok: false, code: "SAMPLE_OUTSIDE_CLOCKED_TIME", index: i };
    }
    if (pauses.some((p) => Date.parse(p.start) <= t &&
      (p.end === null || t < Date.parse(p.end)))) {
      return { ok: false, code: "TRACKING_PAUSED", index: i };
    }
  }
  return null;
}

/**
 * The server's check of one batch, in the order the server runs it:
 * consent and token, the record, the shape, then each minute's time.
 * The first failure refuses the whole batch. Minutes already stored
 * are duplicates, not errors (uploads are idempotent).
 */
export function checkBatch(b: Batch, t: BatchTerms): BatchResult {
  const tok = t.latest === null ? "CONSENT_REQUIRED" : tokenStatus({
    tokenId: b.tokenId, employeeId: t.latest.employeeId,
    noticeVersion: t.latest.noticeVersion, grantedAt: t.latest.at },
  t.latest, t.noticeVersion);
  if (tok !== "ok") return { ok: false, code: tok };
  if (t.record === null || t.record.id !== b.attendanceId) {
    return { ok: false, code: "NOT_REMOTE_RECORD" };
  }
  const shape = shapeError(b, t.categories);
  if (shape !== null) return shape;
  const time = timeError(b, t.record, t.pauses);
  if (time !== null) return time;
  const dup = b.minutes.filter((m) => t.stored.has(m.at)).length;
  return { ok: true, accepted: b.minutes.length - dup, duplicates: dup };
}
