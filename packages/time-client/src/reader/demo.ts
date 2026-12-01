import { clockTime } from "../devices/fields";
import type {
  PullRequest,
  PullResult,
  RawReaderPunch,
  ReaderConnector,
} from "./types";

/**
 * The Demo reader: a fictional connector that makes punches on a fixed
 * schedule from the demo's own clock (passed in as `until`), with no
 * randomness. Each person code punches in and out every day; one code
 * no one holds punches in (the unmatched list has something to show);
 * one line a day is malformed (the sync log has an error to show); and
 * every pull sends again the ten minutes before its cursor, as many
 * readers do, so the duplicate check has work.
 */
export const DEMO_READER_NAME = "Demo reader";
export const DEMO_READER_ID = "demo-reader";
export const DEMO_READER_DEVICE = "DEMO-RD-01";
export const DEMO_STRAY_PERSON = "9999";

/** The Demo reader's sync times on a day (local, Dubai). */
export const DEMO_SYNC_SLOTS: readonly string[] = ["08:30:00",
  "12:30:00", "17:30:00"];

/** The end of the demo's n-th sync (1-based) on a day. */
export function demoSyncUntil(day: string, n: number): string {
  const i = Math.min(Math.max(n, 1), DEMO_SYNC_SLOTS.length) - 1;
  return `${day}T${DEMO_SYNC_SLOTS[i]!}`;
}

/** Minutes a pull reaches back before its cursor (resent punches). */
export const RESEND_MINUTES = 10;

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const AT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/;

const at = (day: string, minutes: number): string =>
  `${day}T${clockTime(Math.floor(minutes / 60), minutes % 60) ?? ""}`;

function nextDay(day: string): string {
  const m = DAY.exec(day)!;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1,
    Number(m[3]) + 1));
  return d.toISOString().slice(0, 10);
}

/** Local `at` less some minutes, as a local `at` again. */
function earlier(local: string, minutes: number): string {
  const ms = Date.parse(`${local}Z`) - minutes * 60_000;
  return new Date(ms).toISOString().slice(0, 19);
}

/** The schedule's punches for one day, in time order. */
export function demoDay(day: string, deviceCode: string,
  personCodes: readonly string[]): RawReaderPunch[] {
  if (!DAY.test(day)) throw new Error(`demoDay: bad day ${day}`);
  const out: RawReaderPunch[] = [];
  personCodes.forEach((personCode, i) => {
    out.push({ deviceCode, personCode, direction: "in",
      at: at(day, 7 * 60 + 40 + ((i * 7) % 35)) },
    { deviceCode, personCode, direction: "out",
      at: at(day, 16 * 60 + 30 + ((i * 11) % 50)) });
  });
  out.push({ deviceCode, personCode: DEMO_STRAY_PERSON, direction: "in",
    at: at(day, 8 * 60 + 12) });
  // A line the reader garbled: no person code (one error a day).
  out.push({ deviceCode, personCode: "", direction: "in",
    at: at(day, 12 * 60 + 5) });
  return out.sort((a, b) => a.at.localeCompare(b.at));
}

export interface DemoReaderOptions {
  personCodes: readonly string[];
  /** Spans whose first try fails offline (a retry succeeds). */
  failFirstTry?: readonly string[];
}

/** The spans the demo story fails once by default. */
export const DEMO_FAIL_FIRST_TRY = (day: string): string[] =>
  [demoSyncUntil(day, 2)];

/** At most this many days in one pull (a decision, not a limit). */
export const MAX_PULL_DAYS = 31;

export function demoReader(o: DemoReaderOptions): ReaderConnector {
  const fail = new Set(o.failFirstTry ?? []);
  return {
    id: DEMO_READER_ID,
    name: DEMO_READER_NAME,
    demo: true,
    pull(req: PullRequest): PullResult {
      if (!AT.test(req.until)) {
        throw new Error(`demoReader: bad until ${req.until}`);
      }
      if (req.attempt <= 1 && fail.has(req.until)) {
        return { ok: false, failure: "offline" };
      }
      const from = req.since === null ? null
        : earlier(req.since, RESEND_MINUTES);
      const last = req.until.slice(0, 10);
      let day = from === null ? last : from.slice(0, 10);
      const punches: RawReaderPunch[] = [];
      for (let n = 0; n < MAX_PULL_DAYS && day <= last; n += 1) {
        for (const p of demoDay(day, req.deviceCode, o.personCodes)) {
          if (p.at <= req.until && (from === null || p.at > from)) {
            punches.push(p);
          }
        }
        day = nextDay(day);
      }
      return { ok: true, punches };
    },
  };
}
