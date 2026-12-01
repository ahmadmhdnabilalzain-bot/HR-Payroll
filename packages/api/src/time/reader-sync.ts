import type { ReaderSyncLogEntry, ReaderSyncRun } from "@payroll/contract";
import { staffBadge } from "@payroll/time-client/devices";
import {
  DEMO_FAIL_FIRST_TRY,
  RESEND_MINUTES,
  demoReader,
  peopleMap,
  syncRun,
  type EmploymentWindow,
  type SyncedPunch,
} from "@payroll/time-client/reader";
import type { Db } from "../db/db";
import { ApiError } from "../http/errors";
import { writeDeviceAttendance } from "./device-attendance";
import { insertPunch } from "./device-punches";
import {
  iso,
  toLogEntry,
  type RegistryRow,
  type RunRow,
} from "./reader-store";

/**
 * One reader sync run on the server: the pure run from
 * @payroll/time-client/reader (pull, repeats left out, person code to
 * person, a punch kept only inside the person's employment, Dubai time
 * to UTC), then each punch kept in device_punches; a matched one is
 * booked in the attendance register as source 'reader', the rest wait
 * there for a match. Every run, failed or not, is one row of the sync
 * log, and the log holds no raw line.
 */
const OFFSET_MS = 4 * 3600 * 1000;
const RESEND_MS = RESEND_MINUTES * 60 * 1000;

/** UTC instant to the reader's Dubai wall time, to the second. */
export const dubaiLocal = (at: string): string =>
  new Date(Date.parse(at) + OFFSET_MS).toISOString().slice(0, 19);
const utcOf = (local: string): string =>
  new Date(Date.parse(`${local}Z`) - OFFSET_MS).toISOString();

/**
 * A demo reader whose code holds OFFLINE fails every first try (the
 * retry answers), so the sync log's retry can be shown at any hour.
 */
export const flaky = (code: string): boolean => code.includes("OFFLINE");

/** How many staff codes the Demo reader sends (the first by number). */
export const DEMO_READER_STAFF = 3;

export interface RunCtx {
  companyId: string;
  actorId: string;
  now: string;
  newId: () => string;
}

export interface RunSpec {
  reader: RegistryRow;
  attempt: number;
  retryOf: string | null;
  /** The cursor the run starts from (UTC), or null. */
  cursor: string | null;
  /** The instant the run reaches to (UTC). */
  until: string;
}

/** Everyone on file: their badges and their employment spans. */
async function people(tx: Db, companyId: string) {
  const rows = await tx.query<{ id: string; number: string;
    joining_date: string; last_working_date: string | null }>(
    `SELECT id, number, joining_date, last_working_date FROM employees
     WHERE company_id = $1 ORDER BY number, id`, [companyId]);
  const holders = rows.map((r) => ({ employeeId: r.id,
    badges: [staffBadge(r.number)].filter((b): b is string => b !== null) }));
  const codes = holders.flatMap((h) => h.badges).slice(0, DEMO_READER_STAFF);
  const employment = new Map<string, EmploymentWindow>(rows.map((r) => [
    r.id, { joiningDate: r.joining_date,
      lastWorkingDate: r.last_working_date }]));
  return { map: peopleMap(holders), codes, employment };
}

/**
 * The duplicate keys of this reader's punches kept in the run's span:
 * from the cursor less the resent minutes (a pull reaches back over
 * them) to the run's end. Punches kept before the span cannot repeat
 * in this run, so they are not loaded.
 */
async function keptKeys(tx: Db, companyId: string, code: string,
  span: { from: string | null; until: string }): Promise<Set<string>> {
  const from = span.from === null ? null
    : new Date(Date.parse(span.from) - RESEND_MS).toISOString();
  const rows = await tx.query<{ badge_key: string; at: string | Date }>(
    `SELECT badge_key, at FROM device_punches
     WHERE company_id = $1 AND device_code = $2
       AND at <= $3::timestamptz
       AND ($4::timestamptz IS NULL OR at >= $4::timestamptz)`,
    [companyId, code, span.until, from]);
  return new Set(rows.map((r) =>
    `${code}|${r.badge_key}|${dubaiLocal(iso(r.at))}`));
}

export async function runOnce(tx: Db, c: RunCtx, s: RunSpec)
  : Promise<ReaderSyncRun> {
  if (!s.reader.active) throw new ApiError("READER_DEVICE_INACTIVE");
  const who = await people(tx, c.companyId);
  const untilLocal = dubaiLocal(s.until);
  const r = syncRun({
    connector: demoReader({ personCodes: who.codes,
      failFirstTry: [...DEMO_FAIL_FIRST_TRY(untilLocal.slice(0, 10)),
        ...(flaky(s.reader.code) ? [untilLocal] : [])] }),
    deviceCode: s.reader.code, attempt: s.attempt,
    cursor: s.cursor === null ? null : dubaiLocal(s.cursor),
    until: untilLocal,
    kept: await keptKeys(tx, c.companyId, s.reader.code,
      { from: s.cursor, until: s.until }),
    people: who.map, employment: who.employment,
    devices: [{ code: s.reader.code, status: "active" }],
  });
  const errors: ReaderSyncLogEntry["errors"] = [...r.errors];
  const attendanceIds: string[] = [];
  const unmatchedPunchIds: string[] = [];
  let duplicates = r.duplicates;
  const keep = async (p: SyncedPunch) => insertPunch(tx, { id: c.newId(),
    companyId: c.companyId, userId: c.actorId, now: c.now,
    p: { deviceCode: p.deviceCode, badge: p.badge, at: p.atUtc,
      direction: p.direction } });
  for (const p of r.punches) {
    const row = await keep(p);
    if (row === null) {
      duplicates += 1;
      continue;
    }
    try {
      const a = await writeDeviceAttendance(tx, row, { companyId:
        c.companyId, employeeId: p.employeeId, actorId: c.actorId,
        now: c.now, newId: c.newId });
      await tx.query(
        `UPDATE device_punches SET status = 'matched', employee_id = $3,
           decided_by = $4, decided_at = $5
         WHERE company_id = $1 AND id = $2`,
        [c.companyId, row.id, p.employeeId, c.actorId, c.now]);
      await tx.query(
        `UPDATE attendance SET source = 'reader'
         WHERE company_id = $1 AND device_punch_id = $2`,
        [c.companyId, row.id]);
      attendanceIds.push(a.attendanceId);
    } catch (e) {
      if (!(e instanceof ApiError)) throw e;
      // Refused by the register (a locked day, an open record, a day
      // outside employment): the punch waits for a person to look, and
      // the log names the line and the problem.
      errors.push({ index: p.index, problem: "attendance" });
      unmatchedPunchIds.push(row.id);
    }
  }
  for (const p of r.unmatched) {
    const row = await keep(p);
    if (row === null) duplicates += 1;
    else unmatchedPunchIds.push(row.id);
  }
  const cursorAfter = r.cursor === null ? null : utcOf(r.cursor);
  const [run] = await tx.query<RunRow>(
    `INSERT INTO device_sync_runs (id, company_id, device_code, connector,
       status, failure, attempt, retry_of, cursor_before, cursor_after,
       until_at, pulled, matched, unmatched, duplicates, errors,
       started_at, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,
       $15, $16::jsonb, $17, $18) RETURNING *`,
    [c.newId(), c.companyId, s.reader.code, s.reader.connector, r.status,
      r.failure, s.attempt, s.retryOf, s.cursor, cursorAfter, s.until,
      r.pulled, attendanceIds.length, unmatchedPunchIds.length, duplicates,
      JSON.stringify(errors), c.now, c.actorId]);
  if (r.status === "ok") {
    await tx.query(
      `UPDATE device_registry
         SET sync_cursor = GREATEST(sync_cursor, $3::timestamptz),
           last_sync_at = $4
       WHERE company_id = $1 AND code = $2`,
      [c.companyId, s.reader.code, cursorAfter, c.now]);
  } else {
    await tx.query(
      `UPDATE device_registry SET last_sync_at = $3
       WHERE company_id = $1 AND code = $2`,
      [c.companyId, s.reader.code, c.now]);
  }
  if (s.retryOf !== null) {
    await tx.query(
      `UPDATE device_sync_runs SET retried = true
       WHERE company_id = $1 AND id = $2`, [c.companyId, s.retryOf]);
  }
  return { ...toLogEntry(run!), attendanceIds, unmatchedPunchIds };
}
