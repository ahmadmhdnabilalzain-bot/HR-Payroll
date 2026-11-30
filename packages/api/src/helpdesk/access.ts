import type { HelpdeskSeat } from "@payroll/contract";
import { CodedError } from "../coded-error";
import { ApiError } from "../http/errors";
import type { Db } from "../db/db";
import { readServed } from "../tenant/read";

/**
 * Who may do what in the helpdesk: the same five access levels as the
 * web module (apps/web/src/helpdesk/access.ts).
 *
 * The seat is worked out from the caller's membership role and the
 * grants the company gave that role (`tenant_role_grants`), first
 * match wins:
 *  1. a read-only grant (auditor, chairman)  -> read: sees everything,
 *     changes nothing;
 *  2. role `owner` or `hr`, or the grant `service_manager` -> manager:
 *     everything, and queues, policies, hours and the audit trail;
 *  3. the grant `service_agent`              -> agent: works the
 *     tickets of both kinds, never queues, policies or hours;
 *  4. role `it`                              -> it: works staff
 *     tickets only (customer tickets do not exist for this seat);
 *  5. anyone else                            -> requester: raises
 *     staff tickets and reads the replies on their own, never an
 *     internal note, never anyone else's.
 *
 * Every route also needs the module to be ON for the company
 * (`modules.helpdesk.enabled` in the tenant configuration); when it is
 * not, the answer is the coded refusal MODULE_OFF.
 */
export type Seat = HelpdeskSeat;

export interface Who {
  userId: string;
  seat: Seat;
}

/** The module switch: absent or disabled is OFF. */
export async function assertModuleOn(tx: Db, companyId: string)
  : Promise<void> {
  const s = await readServed(tx, companyId);
  if (s.config.modules["helpdesk"]?.enabled !== true) {
    throw new CodedError("MODULE_OFF",
      "The helpdesk module is not switched on for this company");
  }
}

const READ_ONLY = ["auditor_readonly", "chairman_readonly"];

export async function loadWho(tx: Db, companyId: string, userId: string)
  : Promise<Who> {
  const [m] = await tx.query<{ role: string }>(
    `SELECT role FROM memberships WHERE company_id = $1 AND user_id = $2
       AND revoked_at IS NULL`, [companyId, userId]);
  if (m === undefined) throw new ApiError("FORBIDDEN");
  const role = m.role;
  const [g] = await tx.query<{ grants: string[] }>(
    `SELECT grants FROM tenant_role_grants WHERE company_id = $1
       AND role_id = $2`, [companyId, role]);
  const grants = g?.grants ?? [];
  const has = (x: string) => grants.includes(x);
  let seat: Seat = "requester";
  if (READ_ONLY.some(has)) seat = "read";
  else if (role === "owner" || role === "hr" || has("service_manager")) {
    seat = "manager";
  } else if (has("service_agent")) seat = "agent";
  else if (role === "it") seat = "it";
  return { userId, seat };
}

/** Works tickets: manager, agent or IT. */
export const mayWork = (w: Who): boolean =>
  w.seat === "manager" || w.seat === "agent" || w.seat === "it";

export function assertWorker(w: Who): void {
  if (w.seat === "read") {
    throw new CodedError("HELPDESK_READ_ONLY", "This seat is read only");
  }
  if (!mayWork(w)) {
    throw new CodedError("HELPDESK_AGENT_ONLY",
      "Only the people who work tickets may do this");
  }
}

/** Anyone who may raise a ticket (not a read-only seat). */
export function assertWriter(w: Who): void {
  if (w.seat === "read") {
    throw new CodedError("HELPDESK_READ_ONLY", "This seat is read only");
  }
}

export function assertManager(w: Who): void {
  if (w.seat !== "manager") {
    throw new CodedError("HELPDESK_MANAGER_ONLY",
      "This needs a service desk manager");
  }
}

/** May this seat see queues and hours (every seat but a requester). */
export function assertViewer(w: Who): void {
  if (w.seat === "requester") {
    throw new CodedError("HELPDESK_AGENT_ONLY",
      "Only the people who work tickets may see this");
  }
}

/** The tickets a seat may see, as a SQL condition on `t` and `$n`. */
export function visibleSql(w: Who, userParam: string): string {
  const me = `${userParam}::uuid`;
  if (w.seat === "it") return `(${me} IS NOT NULL AND t.kind = 'staff')`;
  if (w.seat === "requester") {
    return `(t.kind = 'staff' AND t.employee_id = ${me})`;
  }
  return `(${me} IS NOT NULL)`;
}
