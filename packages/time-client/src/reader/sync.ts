import { localToUtc, DUBAI_OFFSET_MINUTES } from "../devices/time";
import { badgeKey, clockTime, validDay } from "../devices/fields";
import type { BadgeHolder, KnownDevice } from "../devices/match";
import { punchKey } from "../devices/parse";
import type { NormalPunch, PunchDirection } from "../devices/types";
import {
  outsideEmployment,
  type EmploymentWindow,
  type OutsideEmployment,
} from "./employment";
import type {
  RawReaderPunch,
  ReaderConnector,
  ReaderFailure,
} from "./types";

/**
 * One sync run, pure: pull from the connector since the cursor, check
 * each raw punch, leave out repeats (the devices' own punchKey), map the
 * reader's person code to a person, keep a punch only on a day the
 * person was employed, and turn the reader's Dubai wall time into UTC.
 * Nothing here reads a clock: `until` is passed in.
 */
const DEVICE = /^[A-Z0-9][A-Z0-9-]{1,31}$/;
const PERSON = /^[A-Z0-9]{1,20}$/;
const AT = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})$/;

/**
 * Why one raw punch could not be kept: a stable code. The two last ones
 * are a punch on a day outside the person's employment.
 */
export type SyncProblem = "device" | "person" | "time" | "direction" |
  OutsideEmployment;

/**
 * One line the run could not keep. It carries the line's place in what
 * the reader sent and the problem, never the line itself: a raw line
 * holds a person's code.
 */
export interface SyncError {
  /** 0-based place in what the reader sent. */
  index: number;
  problem: SyncProblem;
}

export type ReaderUnmatchedReason = "unknown-person" | "unknown-device" |
  "disabled-device" | OutsideEmployment;

export interface SyncedPunch extends NormalPunch {
  /** The time in UTC (`...Z`). */
  atUtc: string;
  /** The duplicate key (device, person code, local time). */
  key: string;
  /** 0-based place of the line in what the reader sent. */
  index: number;
  source: "reader";
}

export interface MatchedPunch extends SyncedPunch {
  employeeId: string;
}

export interface UnmatchedPunch extends SyncedPunch {
  reason: ReaderUnmatchedReason;
}

export interface SyncInput {
  connector: ReaderConnector;
  deviceCode: string;
  cursor: string | null;
  /** Local (Dubai) time the run reaches to, `YYYY-MM-DDTHH:MM:SS`. */
  until: string;
  /** 1 for a first try; a retry passes the next number. */
  attempt?: number;
  /** Keys already kept (earlier runs and imports). */
  kept: ReadonlySet<string>;
  /** Person code (leading zeros aside) to employee id. */
  people: ReadonlyMap<string, string>;
  /** Each employee id's employment span (every id in `people`). */
  employment: ReadonlyMap<string, EmploymentWindow>;
  /** The registry; a device not listed, or disabled, never matches. */
  devices: readonly KnownDevice[];
  offsetMinutes?: number;
}

export interface SyncResult {
  status: "ok" | "failed";
  failure: ReaderFailure | null;
  attempt: number;
  /** How many raw punches the reader sent. */
  pulled: number;
  punches: MatchedPunch[];
  unmatched: UnmatchedPunch[];
  duplicates: number;
  errors: SyncError[];
  /** The cursor after the run: `until` when it worked, else unchanged. */
  cursor: string | null;
}

function check(p: RawReaderPunch): NormalPunch | SyncProblem {
  const deviceCode = String(p.deviceCode ?? "").trim().toUpperCase();
  const badge = String(p.personCode ?? "").trim().toUpperCase();
  if (!DEVICE.test(deviceCode)) return "device";
  if (!PERSON.test(badge)) return "person";
  const m = AT.exec(String(p.at ?? ""));
  if (m === null || !validDay(Number(m[1]), Number(m[2]), Number(m[3])) ||
    clockTime(Number(m[4]), Number(m[5]), Number(m[6])) === null) {
    return "time";
  }
  const d: unknown = p.direction;
  if (d !== null && d !== "in" && d !== "out") return "direction";
  return { deviceCode, badge, at: p.at, direction: d as PunchDirection |
    null };
}

/** People whose codes are theirs alone, as the map syncRun reads. */
export function peopleMap(holders: readonly BadgeHolder[])
  : Map<string, string> {
  const count = new Map<string, number>();
  for (const h of holders) {
    for (const b of new Set(h.badges.map(badgeKey))) {
      count.set(b, (count.get(b) ?? 0) + 1);
    }
  }
  const out = new Map<string, string>();
  for (const h of holders) {
    for (const b of h.badges.map(badgeKey)) {
      if (count.get(b) === 1) out.set(b, h.employeeId);
    }
  }
  return out;
}

export function syncRun(i: SyncInput): SyncResult {
  const attempt = i.attempt ?? 1;
  const offset = i.offsetMinutes ?? DUBAI_OFFSET_MINUTES;
  const pulled = i.connector.pull({ deviceCode: i.deviceCode,
    since: i.cursor, until: i.until, attempt });
  const empty = { attempt, punches: [], unmatched: [], duplicates: 0,
    errors: [] };
  if (!pulled.ok) {
    return { ...empty, status: "failed", failure: pulled.failure,
      pulled: 0, cursor: i.cursor };
  }
  const seen = new Set(i.kept);
  const punches: MatchedPunch[] = [];
  const unmatched: UnmatchedPunch[] = [];
  const errors: SyncError[] = [];
  let duplicates = 0;
  pulled.punches.forEach((raw, index) => {
    const n = check(raw);
    if (typeof n === "string") {
      errors.push({ index, problem: n });
      return;
    }
    const key = punchKey(n);
    if (seen.has(key)) {
      duplicates += 1;
      return;
    }
    seen.add(key);
    const s: SyncedPunch = { ...n, atUtc: localToUtc(n.at, offset), key,
      index, source: "reader" };
    const dev = i.devices.find((d) => d.code === n.deviceCode);
    const who = i.people.get(badgeKey(n.badge));
    const term = who === undefined ? undefined : i.employment.get(who);
    const outside = term === undefined ? null
      : outsideEmployment(n.at.slice(0, 10), term);
    if (dev === undefined) unmatched.push({ ...s, reason: "unknown-device" });
    else if (dev.status === "disabled") {
      unmatched.push({ ...s, reason: "disabled-device" });
    } else if (who === undefined || term === undefined) {
      unmatched.push({ ...s, reason: "unknown-person" });
    } else if (outside !== null) {
      // Kept awaiting a match, never matched: the day is outside the
      // person's employment. The log says why, by its problem word.
      unmatched.push({ ...s, reason: outside });
      errors.push({ index, problem: outside });
    } else punches.push({ ...s, employeeId: who });
  });
  const cursor = i.cursor !== null && i.cursor > i.until ? i.cursor
    : i.until;
  return { status: "ok", failure: null, attempt, pulled:
    pulled.punches.length, punches, unmatched, duplicates, errors, cursor };
}
