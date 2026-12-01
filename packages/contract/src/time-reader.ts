import { z } from "zod";
import { Id, pageOf, text, Timestamp } from "./primitives";
import { DeviceCode } from "./time-devices";

/**
 * Live reader sync. A registry of readers (code, site, kind), and one
 * sync run at a time per reader: the server pulls from the reader's
 * connector since its cursor, leaves out repeats, maps the reader's
 * person code to a person, turns Dubai wall time into UTC, books each
 * matched punch in the attendance register (source `reader`) and
 * leaves the rest awaiting a match on the device punch routes. The
 * only connector is the Demo reader (fictional). Times are UTC.
 */
export const ReaderKind = z.enum(["face", "fingerprint", "card",
  "kiosk"]);
export type ReaderKind = z.infer<typeof ReaderKind>;

/** The connectors a reader may use; the Demo reader alone for now. */
export const ReaderConnectorId = z.enum(["demo-reader"]);

export const DeviceRegistryInput = z.object({
  code: DeviceCode,
  site: text(1, 100),
  kind: ReaderKind,
  active: z.boolean().default(true),
}).strict();
export type DeviceRegistryInput = z.infer<typeof DeviceRegistryInput>;

export const DeviceRegistryEntry = z.object({
  id: Id,
  code: DeviceCode,
  site: z.string(),
  kind: ReaderKind,
  active: z.boolean(),
  connector: ReaderConnectorId,
  /** The connector's name on screen ("Demo reader"). */
  connectorName: z.string(),
  /** Where the next sync starts; null before the first. */
  cursor: Timestamp.nullable(),
  lastSyncAt: Timestamp.nullable(),
  createdAt: Timestamp,
});
export type DeviceRegistryEntry = z.infer<typeof DeviceRegistryEntry>;
/** Rows per page of a reader list when no limit is asked. */
export const READER_PAGE_DEFAULT = 50;
/** The most rows one reader list page holds. */
export const READER_PAGE_MAX = 200;
const PageLimit = z.coerce.number().int().min(1).max(READER_PAGE_MAX)
  .optional();
/** A sync run's cursor: its start (microseconds, UTC), `|`, its id. */
export const READER_RUN_CURSOR =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z\|[0-9a-f-]{36}$/;

/**
 * Registry list: `limit` rows in code order, from the `after` code (the
 * `next` of the page before).
 */
export const DeviceRegistryQuery = z.object({
  limit: PageLimit,
  after: DeviceCode.optional(),
});
export type DeviceRegistryQuery = z.infer<typeof DeviceRegistryQuery>;
export const DeviceRegistryList = pageOf(DeviceRegistryEntry);

export const ReaderSyncRequest = z.object({
  deviceCode: DeviceCode,
}).strict();
export type ReaderSyncRequest = z.infer<typeof ReaderSyncRequest>;

export const ReaderSyncStatus = z.enum(["ok", "failed"]);
export const ReaderFailure = z.enum(["offline", "timeout", "refused"]);
export const ReaderSyncProblem = z.enum(["device", "person", "time",
  "direction", "attendance", "before-start-date",
  "after-last-working-date"]);

/**
 * One line the run could not keep: its place in what the reader sent,
 * and the problem. The line itself is never kept or sent (it holds a
 * person's code).
 */
export const ReaderSyncError = z.object({
  index: z.number().int().min(0),
  problem: ReaderSyncProblem,
});

/** One run as the sync log keeps it. */
export const ReaderSyncLogEntry = z.object({
  id: Id,
  deviceCode: DeviceCode,
  connector: ReaderConnectorId,
  status: ReaderSyncStatus,
  failure: ReaderFailure.nullable(),
  attempt: z.number().int().min(1),
  /** The failed run this one tried again, if any. */
  retryOf: Id.nullable(),
  /** True once a later run has tried this failed one again. */
  retried: z.boolean(),
  cursorBefore: Timestamp.nullable(),
  cursorAfter: Timestamp.nullable(),
  pulled: z.number().int().min(0),
  matched: z.number().int().min(0),
  unmatched: z.number().int().min(0),
  duplicates: z.number().int().min(0),
  errors: z.array(ReaderSyncError),
  startedAt: Timestamp,
});
export type ReaderSyncLogEntry = z.infer<typeof ReaderSyncLogEntry>;
/** The sync log, newest first, one page at a time. */
export const ReaderSyncLog = pageOf(ReaderSyncLogEntry);

export const ReaderSyncLogQuery = z.object({
  deviceCode: DeviceCode.optional(),
  status: ReaderSyncStatus.optional(),
  limit: PageLimit,
  /** The `next` of the page before. */
  after: z.string().regex(READER_RUN_CURSOR).optional(),
});
export type ReaderSyncLogQuery = z.infer<typeof ReaderSyncLogQuery>;

/** A run and what it wrote: attendance rows and punches to match. */
export const ReaderSyncRun = ReaderSyncLogEntry.extend({
  attendanceIds: z.array(Id),
  unmatchedPunchIds: z.array(Id),
});
export type ReaderSyncRun = z.infer<typeof ReaderSyncRun>;

/** The IT health tile: the last sync and what needs a look. */
export const ReaderHealth = z.object({
  devices: z.number().int().min(0),
  activeDevices: z.number().int().min(0),
  lastSyncAt: Timestamp.nullable(),
  lastStatus: ReaderSyncStatus.nullable(),
  /** Failed runs no later run has tried again. */
  failedRuns: z.number().int().min(0),
  /** Punch errors in the runs of the last 24 hours. */
  errorCount: z.number().int().min(0),
  /** Punches from any reader still awaiting a match. */
  awaitingMatch: z.number().int().min(0),
});
export type ReaderHealth = z.infer<typeof ReaderHealth>;
