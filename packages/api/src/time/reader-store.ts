import {
  READER_PAGE_DEFAULT,
  type DeviceRegistryEntry,
  type DeviceRegistryInput,
  type DeviceRegistryQuery,
  type ReaderHealth,
  type ReaderSyncLogEntry,
  type ReaderSyncLogQuery,
} from "@payroll/contract";
import { DEMO_READER_NAME } from "@payroll/time-client/reader";
import type { Db } from "../db/db";
import { ApiError } from "../http/errors";

/** One page of rows: `truncated` when more exist past it. */
export interface Page<T> {
  items: T[];
  truncated: boolean;
  next: string | null;
}

/**
 * The rows of one page from `limit` + 1 fetched: one row more than the
 * page shows says whether more exist, and `next` names the last row
 * shown so the next call starts after it.
 */
function pageOfRows<T>(fetched: readonly T[], limit: number,
  cursorOf: (last: T) => string): Page<T> {
  const items = fetched.slice(0, limit);
  const last = items.at(-1);
  const truncated = fetched.length > limit;
  return { items, truncated, next: truncated && last !== undefined
    ? cursorOf(last) : null };
}

/** Reader registry and sync log rows, and their contract shapes. */
export interface RegistryRow {
  id: string;
  code: string;
  site: string;
  kind: DeviceRegistryEntry["kind"];
  active: boolean;
  connector: "demo-reader";
  sync_cursor: string | Date | null;
  last_sync_at: string | Date | null;
  created_at: string | Date;
}

export interface RunRow {
  id: string;
  device_code: string;
  connector: "demo-reader";
  status: "ok" | "failed";
  failure: ReaderSyncLogEntry["failure"];
  attempt: number;
  retry_of: string | null;
  retried: boolean;
  cursor_before: string | Date | null;
  cursor_after: string | Date | null;
  until_at: string | Date;
  pulled: number;
  matched: number;
  unmatched: number;
  duplicates: number;
  /** As stored: a list that may hold older fields (see toLogErrors). */
  errors: unknown;
  started_at: string | Date;
  /** The run's paging cursor, set by listRuns only. */
  cur?: string;
}

export const iso = (v: string | Date): string =>
  new Date(v).toISOString();
const isoOrNull = (v: string | Date | null): string | null =>
  v === null ? null : iso(v);

export const toRegistryEntry = (r: RegistryRow): DeviceRegistryEntry => ({
  id: r.id, code: r.code, site: r.site, kind: r.kind, active: r.active,
  connector: r.connector, connectorName: DEMO_READER_NAME,
  cursor: isoOrNull(r.sync_cursor), lastSyncAt: isoOrNull(r.last_sync_at),
  createdAt: iso(r.created_at) });

/**
 * Each stored error as the contract shows it: the line's place and the
 * problem word. Any other field a stored row holds (a raw line from an
 * older run, say) is dropped here, so the read path never returns it.
 */
export const toLogErrors = (v: unknown): ReaderSyncLogEntry["errors"] => {
  const list: unknown = typeof v === "string" ? JSON.parse(v) : v;
  if (!Array.isArray(list)) return [];
  return list.map((e: { index: unknown; problem: unknown }) => ({
    index: Number(e.index),
    problem: e.problem as ReaderSyncLogEntry["errors"][number]["problem"],
  }));
};

export const toLogEntry = (r: RunRow): ReaderSyncLogEntry => ({
  id: r.id, deviceCode: r.device_code, connector: r.connector,
  status: r.status, failure: r.failure, attempt: Number(r.attempt),
  retryOf: r.retry_of, retried: r.retried,
  cursorBefore: isoOrNull(r.cursor_before),
  cursorAfter: isoOrNull(r.cursor_after), pulled: Number(r.pulled),
  matched: Number(r.matched), unmatched: Number(r.unmatched),
  duplicates: Number(r.duplicates), errors: toLogErrors(r.errors),
  startedAt: iso(r.started_at) });

export async function insertRegistry(tx: Db, n: { id: string;
  companyId: string; userId: string; now: string;
  body: DeviceRegistryInput }): Promise<RegistryRow> {
  const [r] = await tx.query<RegistryRow>(
    `INSERT INTO device_registry (id, company_id, code, site, kind, active,
       created_by, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (company_id, code) DO NOTHING RETURNING *`,
    [n.id, n.companyId, n.body.code, n.body.site, n.body.kind,
      n.body.active, n.userId, n.now]);
  if (r === undefined) throw new ApiError("READER_DEVICE_EXISTS");
  return r;
}

/** Readers in code order: one page, from the `after` code. */
export async function listRegistry(tx: Db, companyId: string,
  q: DeviceRegistryQuery): Promise<Page<RegistryRow>> {
  const limit = q.limit ?? READER_PAGE_DEFAULT;
  const args: unknown[] = [companyId];
  let after = "";
  if (q.after !== undefined) {
    args.push(q.after);
    after = `AND code > $${args.length}`;
  }
  args.push(limit + 1);
  const fetched = await tx.query<RegistryRow>(
    `SELECT * FROM device_registry WHERE company_id = $1 ${after}
     ORDER BY code LIMIT $${args.length}`, args);
  return pageOfRows(fetched, limit, (last) => last.code);
}

/** One reader, locked for its sync; 404 when unknown. */
export async function lockedReader(tx: Db, companyId: string,
  code: string): Promise<RegistryRow> {
  const [r] = await tx.query<RegistryRow>(
    `SELECT * FROM device_registry WHERE company_id = $1 AND code = $2
     FOR UPDATE`, [companyId, code]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

/** A failed run no later run has tried; else 404 or 409. */
export async function retryableRun(tx: Db, companyId: string, id: string)
  : Promise<RunRow> {
  const [r] = await tx.query<RunRow>(
    `SELECT * FROM device_sync_runs WHERE company_id = $1 AND id = $2
     FOR UPDATE`, [companyId, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  if (r.status !== "failed" || r.retried) {
    throw new ApiError("READER_RUN_NOT_RETRYABLE");
  }
  return r;
}

/**
 * The sync log, newest first, one page from the `after` cursor. The
 * cursor carries the start time to the microsecond as the database
 * wrote it, so no run is skipped or repeated at a page edge.
 */
export async function listRuns(tx: Db, companyId: string,
  q: ReaderSyncLogQuery): Promise<Page<RunRow>> {
  const limit = q.limit ?? READER_PAGE_DEFAULT;
  const args: unknown[] = [companyId, q.deviceCode ?? null,
    q.status ?? null];
  let after = "";
  if (q.after !== undefined) {
    const [at, id] = q.after.split("|");
    args.push(at, id);
    after = `AND (started_at, id) < ($${args.length - 1}::timestamptz,
      $${args.length}::uuid)`;
  }
  args.push(limit + 1);
  const fetched = await tx.query<RunRow>(
    `SELECT *, to_char(started_at AT TIME ZONE 'UTC',
         'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS cur
     FROM device_sync_runs WHERE company_id = $1
       AND ($2::text IS NULL OR device_code = $2)
       AND ($3::text IS NULL OR status = $3)
       ${after}
     ORDER BY started_at DESC, id DESC LIMIT $${args.length}`, args);
  return pageOfRows(fetched, limit, (last) => `${last.cur}|${last.id}`);
}

const DAY_MS = 24 * 3600 * 1000;

export async function health(tx: Db, companyId: string, now: string)
  : Promise<ReaderHealth> {
  const [d] = await tx.query<{ n: bigint | number; act: bigint | number }>(
    `SELECT count(*) AS n, count(*) FILTER (WHERE active) AS act
     FROM device_registry WHERE company_id = $1`, [companyId]);
  const [last] = await tx.query<{ started_at: string; status: "ok" |
    "failed" }>(
    `SELECT started_at, status FROM device_sync_runs
     WHERE company_id = $1 ORDER BY started_at DESC, id DESC LIMIT 1`,
    [companyId]);
  const since = new Date(Date.parse(now) - DAY_MS).toISOString();
  const [r] = await tx.query<{ failed: bigint | number;
    errs: bigint | number | null }>(
    `SELECT count(*) FILTER (WHERE status = 'failed' AND NOT retried)
       AS failed,
       coalesce(sum(jsonb_array_length(errors))
         FILTER (WHERE started_at > $2), 0) AS errs
     FROM device_sync_runs WHERE company_id = $1`, [companyId, since]);
  const [w] = await tx.query<{ n: bigint | number }>(
    `SELECT count(*) AS n FROM device_punches p
     WHERE p.company_id = $1 AND p.status = 'awaiting-match'
       AND EXISTS (SELECT 1 FROM device_registry g
         WHERE g.company_id = p.company_id AND g.code = p.device_code)`,
    [companyId]);
  return { devices: Number(d?.n ?? 0), activeDevices: Number(d?.act ?? 0),
    lastSyncAt: last === undefined ? null : iso(last.started_at),
    lastStatus: last?.status ?? null, failedRuns: Number(r?.failed ?? 0),
    errorCount: Number(r?.errs ?? 0), awaitingMatch: Number(w?.n ?? 0) };
}
