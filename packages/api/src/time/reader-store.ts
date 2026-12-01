import type {
  DeviceRegistryEntry,
  DeviceRegistryInput,
  ReaderHealth,
  ReaderSyncLogEntry,
  ReaderSyncLogQuery,
} from "@payroll/contract";
import { DEMO_READER_NAME } from "@payroll/time-client/reader";
import type { Db } from "../db/db";
import { ApiError } from "../http/errors";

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
  errors: ReaderSyncLogEntry["errors"] | string;
  started_at: string | Date;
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

export const toLogEntry = (r: RunRow): ReaderSyncLogEntry => ({
  id: r.id, deviceCode: r.device_code, connector: r.connector,
  status: r.status, failure: r.failure, attempt: Number(r.attempt),
  retryOf: r.retry_of, retried: r.retried,
  cursorBefore: isoOrNull(r.cursor_before),
  cursorAfter: isoOrNull(r.cursor_after), pulled: Number(r.pulled),
  matched: Number(r.matched), unmatched: Number(r.unmatched),
  duplicates: Number(r.duplicates),
  errors: typeof r.errors === "string" ? JSON.parse(r.errors) : r.errors,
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

export const listRegistry = (tx: Db, companyId: string) =>
  tx.query<RegistryRow>(
    `SELECT * FROM device_registry WHERE company_id = $1
     ORDER BY code`, [companyId]);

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

export const listRuns = (tx: Db, companyId: string,
  q: ReaderSyncLogQuery) => tx.query<RunRow>(
  `SELECT * FROM device_sync_runs WHERE company_id = $1
     AND ($2::text IS NULL OR device_code = $2)
     AND ($3::text IS NULL OR status = $3)
   ORDER BY started_at DESC, id DESC`,
  [companyId, q.deviceCode ?? null, q.status ?? null]);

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
