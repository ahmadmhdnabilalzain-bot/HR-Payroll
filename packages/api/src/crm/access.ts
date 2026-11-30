import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import { readServed } from "../tenant/read";

/**
 * Who may do what in CRM (task 16, contract section 1, seats).
 *
 * The seat is worked out in this order, first match wins:
 *  1. membership role `owner` or `hr`  -> manager (an owner is also
 *     the "general manager" who may sign off a quotation of the top
 *     tier);
 *  2. a row in `crm_seats` (set by a manager)
 *       sales_manager -> manager, sales_rep -> rep,
 *       finance_read  -> read, none -> none;
 *  3. any ACTIVE finance grant on any entity of the company (the
 *     finance officer and accountant seats) -> read;
 *  4. otherwise none (the company's `manager` and `employee` roles
 *     have no CRM seat unless a manager gives them one).
 *
 * What each seat may do:
 *  manager  everything: create, edit anyone's, reassign, sign off or
 *           decline quotations, edit templates and seats;
 *  rep      create (the record is theirs), edit and move their own,
 *           submit their own quotations for sign off, send and convert
 *           their own accepted ones; never sign off, never reassign,
 *           never edit templates or seats;
 *  read     lists, records, reports; no write of any kind;
 *  none     the coded refusal CRM_NO_SEAT on every route.
 *
 * Every route also needs the module to be ON for the company
 * (`modules.crm.enabled` in the tenant configuration); when it is not,
 * the answer is the coded refusal MODULE_OFF.
 */
export type Seat = "manager" | "rep" | "read" | "none";

export interface Who {
  userId: string;
  seat: Seat;
  /** The owner of the company: the general manager. */
  isGm: boolean;
}

const SEAT_OF: Record<string, Seat> = {
  sales_manager: "manager", sales_rep: "rep", finance_read: "read",
  none: "none",
};

/** The module switch: absent or disabled is OFF. */
export async function assertModuleOn(tx: Db, companyId: string)
  : Promise<void> {
  const s = await readServed(tx, companyId);
  if (s.config.modules["crm"]?.enabled !== true) {
    throw new CodedError("MODULE_OFF",
      "The CRM module is not switched on for this company");
  }
}

export async function loadWho(tx: Db, companyId: string, userId: string,
  now: string): Promise<Who> {
  const [m] = await tx.query<{ role: string }>(
    `SELECT role FROM memberships WHERE company_id = $1 AND user_id = $2
       AND revoked_at IS NULL`, [companyId, userId]);
  const isGm = m?.role === "owner";
  if (isGm || m?.role === "hr") return { userId, seat: "manager", isGm };
  const [s] = await tx.query<{ role: string }>(
    `SELECT role FROM crm_seats WHERE company_id = $1 AND user_id = $2`,
    [companyId, userId]);
  if (s !== undefined) {
    return { userId, seat: SEAT_OF[s.role] ?? "none", isGm: false };
  }
  const [g] = await tx.query(
    `SELECT 1 FROM finance_grants WHERE company_id = $1 AND user_id = $2
       AND status = 'active' AND expires_at > $3 LIMIT 1`,
    [companyId, userId, now]);
  return { userId, seat: g === undefined ? "none" : "read", isGm: false };
}

export function assertSeat(w: Who): void {
  if (w.seat === "none") {
    throw new CodedError("CRM_NO_SEAT", "You have no CRM seat");
  }
}

/** Create or change anything at all: manager or rep. */
export function assertWriter(w: Who): void {
  assertSeat(w);
  if (w.seat === "read") {
    throw new CodedError("CRM_READ_ONLY", "This CRM seat is read only");
  }
}

export function assertManager(w: Who): void {
  assertSeat(w);
  if (w.seat !== "manager") {
    throw new CodedError("CRM_MANAGER_ONLY", "This needs a sales manager");
  }
}

/** A rep changes only their own record; a manager anyone's. */
export function assertOwns(w: Who, ownerId: string): void {
  assertWriter(w);
  if (w.seat === "rep" && ownerId !== w.userId) {
    throw new CodedError("CRM_NOT_OWNER", "This record is not yours");
  }
}

/** Who a new or reassigned record belongs to: only a manager picks. */
export function ownerFor(w: Who, wanted: string | undefined): string {
  if (wanted === undefined || wanted === w.userId) return w.userId;
  if (w.seat !== "manager") {
    throw new CodedError("CRM_MANAGER_ONLY",
      "Only a sales manager may assign a record to someone else");
  }
  return wanted;
}
