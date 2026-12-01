import type { ReaderSyncLogEntry, ReaderSyncRun } from "@payroll/contract";
import { staffBadge } from "@payroll/time-client/devices";
import {
  DEMO_FAIL_FIRST_TRY,
  demoReader,
  peopleMap,
  syncRun,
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
 * person, Dubai time to UTC), then each punch kept in device_punches;
 * a matched one is booked in the attendance register as source
 * 'reader', the rest wait there for a match. Every run, failed or not,
 * is one row of the sync log.
 */
const OFFSET_MS = 4 * 3600 * 1000;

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

async function people(tx: Db, companyId: string) {
  const rows = await tx.query<{ id: string; number: string }>(
    `SELECT id, number FROM employees WHERE company_id = $1
     ORDER BY number, id`, [companyId]);
  const holders = rows.map((r) => ({ employeeId: r.id,
    badges: [staffBadge(r.number)].filter((b): b is string => b !== null) }));
  const codes = holders.flatMap((h) => h.badges).slice(0, DEMO_READER_STAFF);
  return { map: peopleMap(holders), codes };
}

async function keptKeys(tx: Db, companyId: string, code: string)
  : Promise<Set<string>> {
  const rows = await tx.query<{ badge_key: string; at: string | Date }>(
    `SELECT badge_key, at FROM device_punches
     WHERE company_id = $1 AND device_code = $2`, [companyId, code]);
  return new Set(rows.map((r) =>
    `${code}|${r.badge_key}|${dubaiLocal(iso(r.at))}`));
}

const raw = (p: SyncedPunch): string =>
  `${p.deviceCode},${p.badge},${p.at},${p.direction ?? ""}`;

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
    until: untilLocal, kept: await keptKeys(tx, c.companyId, s.reader.code),
    people: who.map, devices: [{ code: s.reader.code, status: "active" }],
  });
  const errors: ReaderSyncLogEntry["errors"] = r.errors.map((e) => ({
    index: e.index, problem: e.problem, raw: e.raw.slice(0, 200) }));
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
      // Refused by the register (a locked day, an open record): the
      // punch waits for a person to look, and the log says why.
      errors.push({ index: errors.length, problem: "attendance",
        raw: raw(p) });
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
