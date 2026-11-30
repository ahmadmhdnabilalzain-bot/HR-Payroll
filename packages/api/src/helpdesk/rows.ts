import type {
  HelpdeskMessage,
  HelpdeskPolicy,
  HelpdeskQueue,
  HelpdeskTicket,
} from "@payroll/contract";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import { visibleSql, type Who } from "./access";

/** The columns of each table, aliased to the contract's field names. */
export const TICKET_COLS = `t.id, t.ref, t.subject, t.body, t.channel,
  t.kind, t.queue_id AS "queueId", t.priority, t.status, t.category,
  t.requester_name AS "requesterName",
  t.requester_email AS "requesterEmail", t.customer_ref AS "customerRef",
  t.employee_id AS "employeeId", t.assignee,
  t.created_at AS "createdAt", t.first_response_at AS "firstResponseAt",
  t.resolved_at AS "resolvedAt", t.closed_at AS "closedAt", t.pauses,
  t.auto_level AS "autoLevel", t.escalated_to AS "escalatedTo",
  t.escalation_reason AS "escalationReason", t.survey,
  t.related_to AS "relatedTo", t.routed_by AS "routedBy"`;

const MESSAGE_COLS = `id, ticket_id AS "ticketId", kind, by_user AS "by",
  created_at AS "at", body AS "text", msg_key AS "key", msg_arg AS "arg"`;

const QUEUE_COLS = `id, jsonb_build_object('en', name_en, 'ar', name_ar)
  AS name, kind, members, lead, auto, policy_id AS "policyId", keywords,
  last_member AS "last"`;

const POLICY_COLS = `id, jsonb_build_object('en', name_en, 'ar', name_ar)
  AS name, calendar, targets`;

export const notFound = () => new CodedError("HELPDESK_NOT_FOUND",
  "No such ticket, queue or policy");

/** A ticket this seat may see, or the same refusal as a missing one:
 * a seat never learns that a ticket it may not see exists. */
export async function loadTicket(tx: Db, companyId: string, who: Who,
  id: string, lock = false): Promise<HelpdeskTicket> {
  const [t] = await tx.query<HelpdeskTicket>(
    `SELECT ${TICKET_COLS} FROM helpdesk_tickets t
     WHERE t.company_id = $1 AND t.id = $2 AND ${visibleSql(who, "$3")}
     ${lock ? "FOR UPDATE OF t" : ""}`,
    [companyId, id, who.userId]);
  if (t === undefined) throw notFound();
  return forSeat(who, t);
}

/** A requester never gets the internal fields of a ticket: they come
 * back blank, in the contract's shape. */
export function forSeat(who: Who, t: HelpdeskTicket): HelpdeskTicket {
  if (who.seat !== "requester") return t;
  return { ...t, assignee: null, escalatedTo: null, escalationReason: "",
    routedBy: "", autoLevel: 0, pauses: [] };
}

/** The system lines a requester may read. */
const REQUESTER_KEYS = ["status-open", "status-resolved", "status-closed",
  "reopened-by-reply", "survey"];

/** The thread, oldest first. A requester gets the customer and reply
 * lines and a few system lines, never a note or an internal line. */
export function loadMessages(tx: Db, companyId: string, who: Who,
  ticketId: string): Promise<HelpdeskMessage[]> {
  return tx.query<HelpdeskMessage>(
    `SELECT ${MESSAGE_COLS} FROM helpdesk_messages
     WHERE company_id = $1 AND ticket_id = $2
       AND ($3::boolean OR kind IN ('customer', 'reply') OR
         (kind = 'system' AND msg_key = ANY($4::text[])))
     ORDER BY created_at, seq`,
    [companyId, ticketId, who.seat !== "requester", REQUESTER_KEYS]);
}

export async function loadQueue(tx: Db, companyId: string, id: string)
  : Promise<HelpdeskQueue> {
  const [q] = await tx.query<HelpdeskQueue>(
    `SELECT ${QUEUE_COLS} FROM helpdesk_queues
     WHERE company_id = $1 AND id = $2`, [companyId, id]);
  if (q === undefined) throw notFound();
  return q;
}

export function loadQueues(tx: Db, companyId: string, staffOnly: boolean)
  : Promise<HelpdeskQueue[]> {
  return tx.query<HelpdeskQueue>(
    `SELECT ${QUEUE_COLS} FROM helpdesk_queues
     WHERE company_id = $1 AND ($2::boolean = false OR kind = 'staff')
     ORDER BY created_at, id`, [companyId, staffOnly]);
}

export async function loadPolicy(tx: Db, companyId: string, id: string)
  : Promise<HelpdeskPolicy> {
  const [p] = await tx.query<HelpdeskPolicy>(
    `SELECT ${POLICY_COLS} FROM helpdesk_policies
     WHERE company_id = $1 AND id = $2`, [companyId, id]);
  if (p === undefined) throw notFound();
  return p;
}

export function loadPolicies(tx: Db, companyId: string,
  staffOnly = false): Promise<HelpdeskPolicy[]> {
  return tx.query<HelpdeskPolicy>(
    `SELECT ${POLICY_COLS} FROM helpdesk_policies p
     WHERE company_id = $1 AND ($2::boolean = false OR EXISTS (
       SELECT 1 FROM helpdesk_queues q WHERE q.company_id = p.company_id
         AND q.policy_id = p.id AND q.kind = 'staff'))
     ORDER BY created_at, id`, [companyId, staffOnly]);
}

/** Are all of these people active members of the company? */
export async function allMembers(tx: Db, companyId: string,
  ids: readonly string[]): Promise<boolean> {
  const want = [...new Set(ids)];
  const [r] = await tx.query<{ n: number }>(
    `SELECT count(*)::int AS n FROM memberships WHERE company_id = $1
       AND user_id = ANY($2::uuid[]) AND revoked_at IS NULL`,
    [companyId, want]);
  return r?.n === want.length;
}
