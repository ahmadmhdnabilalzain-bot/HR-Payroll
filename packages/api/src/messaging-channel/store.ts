/**
 * The messaging channel's records (migration 2096): the signed setting
 * versions, each person's opt-in events and the send log. Append only.
 * Nothing here is a phone number, a name or message text: a phone is a
 * hash and a reachability flag, a send is its kind and its outcome.
 */
import type { MessagingSettingsPut } from "@payroll/contract";
import { DEFAULT_MESSAGING } from "@payroll/engine";
import type { Db } from "../db/db";

type Notices = MessagingSettingsPut["notices"];

export interface SettingRow {
  version: number;
  channel: "demo" | "messaging-app";
  notices: Notices;
  unreachable: string[];
  setBy: string | null;
  setAt: string | null;
}

/** The defaults before HR sets the channel: the engine's. */
export const DEFAULT_SETTING: SettingRow = { version: 0, channel: "demo",
  notices: { ...DEFAULT_MESSAGING.notices },
  unreachable: [...DEFAULT_MESSAGING.unreachable], setBy: null,
  setAt: null };

export async function latestSetting(tx: Db, co: string)
  : Promise<SettingRow> {
  const [r] = await tx.query<{ version: number; channel: "demo" |
    "messaging-app"; notices: Notices; unreachable: string[];
    set_by: string; set_at: string }>(
    `SELECT version, channel, notices, unreachable, set_by, set_at
     FROM messaging_settings WHERE company_id = $1
     ORDER BY version DESC LIMIT 1`, [co]);
  return r === undefined ? DEFAULT_SETTING : { version: Number(r.version),
    channel: r.channel, notices: r.notices, unreachable: r.unreachable,
    setBy: r.set_by, setAt: r.set_at };
}

export async function addSetting(tx: Db, co: string, row: SettingRow &
  { setBy: string; setAt: string }): Promise<void> {
  await tx.query(
    `INSERT INTO messaging_settings (company_id, version, channel,
       notices, unreachable, set_by, set_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [co, row.version, row.channel, JSON.stringify(row.notices),
      JSON.stringify(row.unreachable), row.setBy, row.setAt]);
}

export interface OptRow {
  optedIn: boolean;
  phoneHash: string | null;
  reachable: boolean;
  at: string;
}

export async function latestOpt(tx: Db, co: string, employeeId: string)
  : Promise<OptRow | null> {
  const [r] = await tx.query<{ opted_in: boolean;
    phone_hash: string | null; reachable: boolean; at: string }>(
    `SELECT opted_in, phone_hash, reachable, at
     FROM messaging_opt_events
     WHERE company_id = $1 AND employee_id = $2
     ORDER BY at DESC, id DESC LIMIT 1`, [co, employeeId]);
  return r === undefined ? null : { optedIn: r.opted_in,
    phoneHash: r.phone_hash, reachable: r.reachable, at: r.at };
}

export async function addOpt(tx: Db, co: string, e: { id: string;
  employeeId: string; optedIn: boolean; phoneHash: string | null;
  reachable: boolean; by: string; at: string }): Promise<void> {
  await tx.query(
    `INSERT INTO messaging_opt_events (id, company_id, employee_id,
       opted_in, phone_hash, reachable, by_user, at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [e.id, co, e.employeeId, e.optedIn, e.phoneHash, e.reachable, e.by,
      e.at]);
}

export interface LogEntry {
  id: string;
  seq: number;
  reference: string;
  employeeId: string;
  kind: "payslip-ready" | "pay-paid" | "leave-booked" |
    "leave-declined" | "test-notice";
  channel: "demo" | "messaging-app";
  simulated: boolean;
  state: "queued" | "delivered" | "failed";
  reason: "" | "demo-unreachable" | "not-connected";
  sentBy: string;
  at: string;
}

interface LogRow {
  id: string; seq: number; reference: string; employee_id: string;
  kind: LogEntry["kind"]; channel: LogEntry["channel"];
  simulated: boolean; state: LogEntry["state"];
  reason: LogEntry["reason"]; sent_by: string; at: string;
}

const COLS = `id, seq, reference, employee_id, kind, channel, simulated,
  state, reason, sent_by, at`;

const toEntry = (r: LogRow): LogEntry => ({ id: r.id, seq: Number(r.seq),
  reference: r.reference, employeeId: r.employee_id, kind: r.kind,
  channel: r.channel, simulated: r.simulated, state: r.state,
  reason: r.reason, sentBy: r.sent_by, at: r.at });

export async function logByKey(tx: Db, co: string, key: string)
  : Promise<LogEntry | null> {
  const [r] = await tx.query<LogRow>(
    `SELECT ${COLS} FROM messaging_send_log
     WHERE company_id = $1 AND idem_key = $2`, [co, key]);
  return r === undefined ? null : toEntry(r);
}

export async function listLog(tx: Db, co: string, limit: number)
  : Promise<LogEntry[]> {
  const rows = await tx.query<LogRow>(
    `SELECT ${COLS} FROM messaging_send_log WHERE company_id = $1
     ORDER BY seq DESC LIMIT $2`, [co, limit]);
  return rows.map(toEntry);
}

/** The next delivery number; the caller holds the company lock. */
export async function nextSeq(tx: Db, co: string): Promise<number> {
  const [r] = await tx.query<{ n: number | null }>(
    "SELECT max(seq) AS n FROM messaging_send_log WHERE company_id = $1",
    [co]);
  return Number(r?.n ?? 0) + 1;
}

export async function addLog(tx: Db, co: string, key: string,
  e: LogEntry): Promise<void> {
  await tx.query(
    `INSERT INTO messaging_send_log (id, company_id, seq, idem_key,
       reference, employee_id, kind, channel, simulated, state, reason,
       sent_by, at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
    [e.id, co, e.seq, key, e.reference, e.employeeId, e.kind, e.channel,
      e.simulated, e.state, e.reason, e.sentBy, e.at]);
}
