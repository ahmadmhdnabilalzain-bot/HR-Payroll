import type {
  SupportAccessLogEntry,
  SupportScope,
  SupportSeat,
} from "@payroll/contract";
import type { Db } from "../db/db";
import { statusOf } from "./support-seat";
import type { SupportStore } from "./support-service";

/**
 * Seats and the access log, read and written in the request's one
 * transaction. The pure service is synchronous, so the sync/async
 * mismatch is handled by reading first: `openSupportWorkspace` loads
 * the company's seats (async), the service runs against an in-memory
 * store (sync), and `flush` writes the changes back (async), all in
 * the same transaction. Writes are only seat upserts and log inserts;
 * the log has no UPDATE grant, so it is only ever inserted into.
 */

interface SeatRow {
  id: string;
  scopes: string[] | string;
  from_ms: number | string;
  to_ms: number | string;
  granted_by: string;
  support_name: string | null;
  support_email: string | null;
  revoked_at: number | string | null;
}

interface LogRow {
  at: number | string;
  seat_id: string;
  scope: string;
  route: string;
  outcome: "opened" | "refused";
  reason: SupportAccessLogEntry["reason"];
}

/** A text[] comes back as an array, or as its `{a,b}` text literal. */
function scopesOf(raw: string[] | string): SupportScope[] {
  const list = Array.isArray(raw) ? raw
    : raw.replace(/^\{|\}$/g, "").split(",").filter((x) => x !== "");
  return list as SupportScope[];
}

function seatOf(row: SeatRow, now: number): SupportSeat {
  const seat = { id: row.id, scopes: scopesOf(row.scopes),
    fromMs: Number(row.from_ms), toMs: Number(row.to_ms),
    grantedBy: row.granted_by,
    // A seat granted before holders existed has none: no request matches
    // an empty email, so such a seat opens nothing.
    supportName: row.support_name ?? "",
    supportEmail: row.support_email ?? "",
    revokedAt: row.revoked_at === null ? null : Number(row.revoked_at) };
  return { ...seat, status: statusOf(seat, now) };
}

/** Every seat of the company, with its status as of `now`. */
export async function loadSupportSeats(tx: Db, companyId: string,
  now: number, lock: boolean): Promise<SupportSeat[]> {
  const rows = await tx.query<SeatRow>(
    `SELECT id, scopes, from_ms, to_ms, granted_by, support_name,
            support_email, revoked_at
       FROM security_support_seats WHERE company_id = $1
      ORDER BY id${lock ? " FOR UPDATE" : ""}`, [companyId]);
  return rows.map((r) => seatOf(r, now));
}

/** The access log, oldest first (the order it was written). */
export async function loadSupportAccessLog(tx: Db, companyId: string)
  : Promise<SupportAccessLogEntry[]> {
  const rows = await tx.query<LogRow>(
    `SELECT at, seat_id, scope, route, outcome, reason
       FROM security_support_access_log WHERE company_id = $1
      ORDER BY seq`, [companyId]);
  return rows.map((r) => ({ at: Number(r.at), seatId: r.seat_id,
    scope: r.scope as SupportScope, route: r.route, outcome: r.outcome,
    reason: r.reason }));
}

export interface SupportWorkspace {
  /** The store the pure service runs against (synchronous). */
  store: SupportStore;
  /**
   * The reason to keep for a seat that is granted in this request, by
   * seat id. Set before the grant; a seat row needs it, the seat does
   * not carry it.
   */
  reasons: Map<string, string>;
  /** Writes the changes made through `store`, in the same transaction. */
  flush(tx: Db, companyId: string): Promise<void>;
}

/**
 * Loads the company's seats (locked when the request may change
 * them, so two revokes cannot interleave) and returns a store over
 * them. Nothing is written until `flush`.
 */
export async function openSupportWorkspace(tx: Db, companyId: string,
  now: number, lock: boolean): Promise<SupportWorkspace> {
  const loaded = await loadSupportSeats(tx, companyId, now, lock);
  const known = new Set(loaded.map((s) => s.id));
  const seats = new Map(loaded.map((s) => [s.id, s]));
  const dirty = new Set<string>();
  const pending: SupportAccessLogEntry[] = [];
  const reasons = new Map<string, string>();
  const store: SupportStore = {
    seats: () => [...seats.values()],
    putSeat: (seat) => {
      seats.set(seat.id, seat);
      dirty.add(seat.id);
    },
    // Only the entries this request wrote; the service never reads it.
    log: () => [...pending],
    appendLog: (entry) => { pending.push(entry); },
  };
  return {
    store,
    reasons,
    flush: async (tx, companyId) => {
      for (const seatId of dirty) {
        const seat = seats.get(seatId)!;
        if (!known.has(seatId)) {
          await tx.query(
            `INSERT INTO security_support_seats (company_id, id, scopes,
               from_ms, to_ms, granted_by, reason, revoked_at,
               support_name, support_email)
             VALUES ($1, $2, $3::text[], $4, $5, $6, $7, $8, $9, $10)`,
            [companyId, seat.id, `{${seat.scopes.join(",")}}`, seat.fromMs,
              seat.toMs, seat.grantedBy, reasons.get(seat.id) ?? "",
              seat.revokedAt, seat.supportName, seat.supportEmail]);
        } else if (seat.revokedAt !== null) {
          // The first revoke time is kept: only a live seat is set.
          await tx.query(
            `UPDATE security_support_seats SET revoked_at = $3
              WHERE company_id = $1 AND id = $2 AND revoked_at IS NULL`,
            [companyId, seat.id, seat.revokedAt]);
        }
      }
      for (const e of pending) {
        await tx.query(
          `INSERT INTO security_support_access_log (company_id, at,
             seat_id, scope, route, outcome, reason)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [companyId, e.at, e.seatId, e.scope, e.route, e.outcome,
            e.reason]);
      }
    },
  };
}
