import { punchKey, type NormalPunch } from "@payroll/time-client/devices";
import {
  DEMO_FAIL_FIRST_TRY,
  DEMO_READER_DEVICE,
  DEMO_READER_NAME,
  demoReader,
  demoSyncUntil,
  peopleMap,
  retryPlan,
  retrySync,
  syncRun,
  type SyncInput,
  type SyncResult,
} from "@payroll/time-client/devices";
import type { DemoData } from "../demo/data/types";
import type { DemoState, Role } from "../demo/state";
import { holders } from "../devices/model";
import type { DeviceRec } from "../devices/state";
import type { ReaderAction, ReaderRunRec } from "./state";

/** Who may open the reader pages: HR and the IT manager act, the
 * General manager reads. No pay is shown on any of them. */
export const READER_ROLES: readonly Role[] = ["hr", "gm", "it"];
export const mayOpen = (r: Role): boolean => READER_ROLES.includes(r);
export const mayAct = (r: Role): boolean => r === "hr" || r === "it";
export const isOn = (s: DemoState): boolean => s.readerSync.on;

/** How many staff codes the Demo reader sends (the first on file). */
export const DEMO_READER_STAFF = 6;

/** The Demo reader as a registry entry (the devices registry). */
export const demoDevice = (asOf: string): DeviceRec => ({
  code: DEMO_READER_DEVICE, site: "Head office", kind: "face",
  adapterId: "csv", status: "active", addedOn: asOf });

export const registered = (s: DemoState): DeviceRec | undefined =>
  s.punchDevices.find((d) => d.code === DEMO_READER_DEVICE);

/** Keys already kept: the reader's own and every device punch. */
export const keptKeys = (s: DemoState): Set<string> => new Set([
  ...s.readerPunches.map(punchKey), ...s.devicePunches.map(punchKey)]);

/** The demo's next sync time slot: one per first try, not per retry. */
export const nextSlot = (s: DemoState): number =>
  s.readerRuns.filter((r) => r.retryOf === null).length + 1;

/** Each person's employment span, from the demo's own people. */
const spans = (d: DemoData) => new Map(d.people.people().map((p) => [p.id,
  { joiningDate: p.joinedOn, lastWorkingDate: p.leftOn }] as const));

function input(d: DemoData, s: DemoState, until: string,
  cursor: string | null): SyncInput {
  const hs = holders(d);
  const codes = hs.slice(0, DEMO_READER_STAFF).flatMap((h) =>
    h.badges.slice(0, 1));
  return {
    connector: demoReader({ personCodes: codes,
      failFirstTry: DEMO_FAIL_FIRST_TRY(d.people.asOf) }),
    deviceCode: DEMO_READER_DEVICE, cursor, until, kept: keptKeys(s),
    people: peopleMap(hs), devices: s.punchDevices,
    employment: spans(d),
  };
}

/** What one run sends: the log entry, its booked punches, and the
 * punches for the devices match page (all pure, from the demo date). */
export interface Planned {
  run: Extract<ReaderAction, { type: "rs-run" }>;
  unmatched: NormalPunch[];
}

function planned(r: SyncResult, cursor: string | null, until: string,
  retryOf: string | null): Planned {
  return {
    run: { type: "rs-run", run: { deviceCode: DEMO_READER_DEVICE,
      connector: DEMO_READER_NAME, status: r.status, failure: r.failure,
      attempt: r.attempt, retryOf, cursorBefore: cursor,
      cursorAfter: r.cursor, until, pulled: r.pulled,
      matched: r.punches.length, unmatched: r.unmatched.length,
      duplicates: r.duplicates, errors: r.errors },
    punches: r.punches.map((p) => ({ employeeId: p.employeeId,
      deviceCode: p.deviceCode, badge: p.badge, at: p.at, atUtc: p.atUtc,
      direction: p.direction, source: "reader" as const })) },
    unmatched: r.unmatched.map((p) => ({ deviceCode: p.deviceCode,
      badge: p.badge, at: p.at, direction: p.direction })),
  };
}

/** One run of the Demo reader at the demo's next sync time. */
export function planRun(d: DemoData, s: DemoState): Planned {
  const until = demoSyncUntil(d.people.asOf, nextSlot(s));
  const cursor = s.readerSync.cursor;
  return planned(syncRun(input(d, s, until, cursor)), cursor, until, null);
}

export const canRetry = (r: ReaderRunRec): boolean =>
  r.status === "failed" && !r.retried && retryPlan(r.attempt).canRetry;

/** The failed run's span again, with the next attempt number. */
export function planRetry(d: DemoData, s: DemoState, f: ReaderRunRec)
  : Planned {
  const i = input(d, s, f.until, f.cursorBefore);
  const failed: SyncResult = { status: "failed", failure: f.failure,
    attempt: f.attempt, pulled: 0, punches: [], unmatched: [],
    duplicates: 0, errors: [], cursor: f.cursorBefore };
  return planned(retrySync(i, failed), f.cursorBefore, f.until, f.id);
}

export interface ReaderHealth {
  lastSyncAt: string | null;
  lastStatus: "ok" | "failed" | null;
  /** Punch errors across the runs. */
  punchErrors: number;
  /** Failed runs no later run has tried again. */
  failedWaiting: number;
  /** The two above, added: the tile's error count. */
  errorCount: number;
  /** Punches booked in the register from the reader. */
  booked: number;
}

export function health(s: DemoState): ReaderHealth {
  const last = s.readerRuns.at(-1);
  const punchErrors = s.readerRuns.reduce((n, r) => n + r.errors.length,
    0);
  const failedWaiting = s.readerRuns.filter((r) => r.status === "failed" &&
    !r.retried).length;
  return { lastSyncAt: last?.until ?? null,
    lastStatus: last?.status ?? null, punchErrors, failedWaiting,
    errorCount: punchErrors + failedWaiting,
    booked: s.readerPunches.length };
}

/** Booked punches of one person, newest first (the register tab). */
export const readerPunchesOf = (s: DemoState, employeeId: string) =>
  s.readerPunches.filter((p) => p.employeeId === employeeId)
    .sort((a, b) => b.at.localeCompare(a.at));
