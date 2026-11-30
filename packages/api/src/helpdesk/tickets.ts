import {
  HELPDESK_TRANSITIONS,
  type HelpdeskQueue,
  type HelpdeskReplyCreate,
  type HelpdeskStatus,
  type HelpdeskTicket,
  type HelpdeskTicketCreate,
} from "@payroll/contract";
import { pickAssignee, routePriority, routeQueue, type RoutedQueue }
  from "@payroll/engine/helpdesk";
import { CodedError } from "../coded-error";
import { assertWorker, assertWriter, visibleSql, type Who }
  from "./access";
import { audit, type Cx } from "./cx";
import {
  allMembers,
  loadMessages,
  loadQueue,
  loadQueues,
  loadTicket,
  notFound,
  TICKET_COLS,
} from "./rows";
import { clocksNow, say, sweep } from "./thread";
import { clean, cleanBody } from "./text";
import { isoOfMinute } from "./time";

const bad = (what: string) => new CodedError("VALIDATION_FAILED", what);

/** A ticket with its thread, as this seat may see it. */
export async function view(c: Cx, id: string) {
  const ticket = await loadTicket(c.tx, c.companyId, c.who, id);
  return { ticket, messages: await loadMessages(c.tx, c.companyId, c.who,
    id) };
}

export async function listTickets(c: Cx, q: { status?: string | undefined;
  kind?: string | undefined; queueId?: string | undefined;
  assignee?: string | undefined }): Promise<HelpdeskTicket[]> {
  return c.tx.query<HelpdeskTicket>(
    `SELECT ${TICKET_COLS} FROM helpdesk_tickets t
     WHERE t.company_id = $2 AND ${visibleSql(c.who, "$1")}
       AND ($3::text IS NULL OR t.status = $3)
       AND ($4::text IS NULL OR t.kind = $4)
       AND ($5::uuid IS NULL OR t.queue_id = $5)
       AND ($6::uuid IS NULL OR t.assignee = $6)
     ORDER BY t.created_at DESC, t.id LIMIT 500`,
    [c.userId, c.companyId, q.status ?? null, q.kind ?? null,
      q.queueId ?? null, q.assignee ?? null]);
}

/* ------------------------------ create ----------------------------- */

const asRouted = (q: HelpdeskQueue): RoutedQueue => ({ id: q.id,
  kind: q.kind, members: q.members, auto: q.auto, keywords: q.keywords,
  last: q.last ?? "" });

async function openLoad(c: Cx, member: string): Promise<number> {
  const [r] = await c.tx.query<{ n: number }>(
    `SELECT count(*)::int AS n FROM helpdesk_tickets
     WHERE company_id = $1 AND assignee = $2
       AND status NOT IN ('resolved', 'closed')`, [c.companyId, member]);
  return r?.n ?? 0;
}

/** The next reference: HD-0001. One statement, so two at once differ. */
async function nextRef(c: Cx): Promise<string> {
  const [r] = await c.tx.query<{ n: number }>(
    `INSERT INTO helpdesk_settings (company_id, ticket_seq, updated_at)
     VALUES ($1, 1, $2)
     ON CONFLICT (company_id) DO UPDATE
       SET ticket_seq = helpdesk_settings.ticket_seq + 1
     RETURNING ticket_seq AS n`, [c.companyId, c.at]);
  return `HD-${String(r!.n).padStart(4, "0")}`;
}

export async function createTicket(c: Cx, i: HelpdeskTicketCreate) {
  assertWriter(c.who);
  const seat = c.who.seat;
  if (i.kind === "customer" && seat !== "manager" && seat !== "agent") {
    throw new CodedError("HELPDESK_STAFF_ONLY",
      "This seat opens staff tickets only");
  }
  const subject = clean(i.subject, 160);
  const body = cleanBody(i.body, 4000);
  if (subject === "" || body === "") throw bad("Say what you need");
  const chooses = seat !== "requester";
  const queues = (await loadQueues(c.tx, c.companyId, false))
    .filter((q) => q.kind === i.kind);
  const text = `${subject} ${body}`;
  let route: { queueId: string; why: string } | null = null;
  if (chooses && i.queueId !== undefined) {
    const q = await loadQueue(c.tx, c.companyId, i.queueId);
    if (q.kind !== i.kind) {
      throw new CodedError("HELPDESK_QUEUE_KIND",
        "That queue is for the other kind of ticket");
    }
    route = { queueId: q.id, why: "chosen" };
  } else route = routeQueue(text, i.kind, queues.map(asRouted));
  const q = queues.find((x) => x.id === route?.queueId);
  if (route === null || q === undefined) {
    throw new CodedError("HELPDESK_NO_QUEUE",
      "No queue for this kind of ticket yet");
  }
  const pr = chooses && i.priority !== undefined
    ? { priority: i.priority, why: "chosen" } : routePriority(text);
  const employeeId = seat === "requester" ? c.userId : i.employeeId;
  if (employeeId !== null && !await allMembers(c.tx, c.companyId,
    [employeeId])) {
    throw new CodedError("HELPDESK_NOT_MEMBER", "Not a member of this " +
      "company");
  }
  const loads = new Map<string, number>();
  for (const m of q.members) loads.set(m, await openLoad(c, m));
  const to = pickAssignee(asRouted(q), (m) => loads.get(m) ?? 0);
  const id = c.newId();
  await c.tx.query(
    `INSERT INTO helpdesk_tickets (id, company_id, ref, subject, body,
       channel, kind, queue_id, priority, status, category,
       requester_name, requester_email, customer_ref, employee_id,
       assignee, created_by, created_at, routed_by, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13,
       $14, $15, $16, $17, $18, $19, $18)`,
    [id, c.companyId, await nextRef(c), subject, body, i.channel, i.kind,
      q.id, pr.priority, to === null ? "new" : "open",
      clean(i.category, 60), clean(i.requesterName, 120),
      clean(i.requesterEmail, 120), clean(i.customerRef, 60), employeeId,
      to, c.userId, c.at, `${route.why}|${pr.why}`]);
  await say(c, id, "customer", body);
  if (to !== null) {
    await say(c, id, "system", "", "assigned", to);
    if (q.auto === "round-robin") {
      await c.tx.query(
        `UPDATE helpdesk_queues SET last_member = $3 WHERE company_id = $1
           AND id = $2`, [c.companyId, q.id, to]);
    }
  }
  await audit(c, "ticket-created", id);
  return view(c, id);
}

/* ------------------------------ working ---------------------------- */

/** A ticket the caller may work: seat, visibility, not closed. */
async function workable(c: Cx, id: string): Promise<HelpdeskTicket> {
  assertWorker(c.who);
  const t = await loadTicket(c.tx, c.companyId, c.who, id);
  if (t.status === "closed") {
    throw new CodedError("HELPDESK_TICKET_CLOSED", "The ticket is closed");
  }
  return t;
}

async function finish(c: Cx, id: string) {
  const t = await loadTicket(c.tx, c.companyId, c.who, id);
  await sweep(c, t);
  return view(c, id);
}

const MOVED: Readonly<Record<HelpdeskStatus, readonly HelpdeskStatus[]>> =
  HELPDESK_TRANSITIONS;

/** A status change with its clock effects: a pause starts when the
 * ticket waits on the customer and ends when it does not; resolving
 * stamps the time; closing asks for the survey. */
async function move(c: Cx, t: HelpdeskTicket, from: HelpdeskStatus,
  to: HelpdeskStatus): Promise<void> {
  const paused = t.pauses.some((p) => p.to === null);
  let pauses = t.pauses;
  if (to === "pending" && !paused) {
    pauses = [...pauses, { from: c.at, to: null }];
  }
  if (to !== "pending" && paused) {
    pauses = pauses.map((p) => p.to === null ? { ...p, to: c.at } : p);
  }
  let resolvedAt = t.resolvedAt;
  let first = t.firstResponseAt;
  if (to === "resolved") {
    resolvedAt = from === "resolved" ? t.resolvedAt : c.at;
    first = first ?? c.at;
  } else resolvedAt = null;
  const closedAt = to === "closed" ? c.at : t.closedAt;
  const survey = to === "closed" ? { askedAt: c.at, score: null,
    comment: "", answeredAt: null, by: null } : t.survey;
  await c.tx.query(
    `UPDATE helpdesk_tickets SET status = $3, pauses = $4::jsonb,
       resolved_at = $5, first_response_at = $6, closed_at = $7,
       survey = $8::jsonb, assignee = $9, updated_at = $10
     WHERE company_id = $1 AND id = $2`,
    [c.companyId, t.id, to, JSON.stringify(pauses), resolvedAt, first,
      closedAt, survey === null ? null : JSON.stringify(survey),
      t.assignee, c.at]);
  if (to !== from) await say(c, t.id, "system", "", `status-${to}`);
}

export async function replyTicket(c: Cx, id: string,
  i: HelpdeskReplyCreate) {
  const t = await workable(c, id);
  const text = cleanBody(i.text, 4000);
  if (text === "") throw bad("Write a reply");
  if (i.then !== t.status && t.status !== "new" &&
    !MOVED[t.status].includes(i.then)) {
    throw new CodedError("HELPDESK_BAD_TRANSITION",
      "That status does not follow this one");
  }
  const base: HelpdeskTicket = { ...t, firstResponseAt:
    t.firstResponseAt ?? c.at, assignee: t.assignee ?? c.userId };
  await say(c, id, "reply", text);
  const from = t.status === "new" ? "open" : t.status;
  await move(c, base, from, i.then);
  await audit(c, "ticket-replied", id);
  return finish(c, id);
}

export async function noteTicket(c: Cx, id: string, text: string) {
  assertWorker(c.who);
  const t = await loadTicket(c.tx, c.companyId, c.who, id);
  const note = cleanBody(text, 4000);
  if (note === "") throw bad("Write a note");
  await say(c, t.id, "note", note);
  await audit(c, "note-added", id);
  return view(c, id);
}

export async function assignTicket(c: Cx, id: string, to: string | null) {
  const t = await workable(c, id);
  if (to !== null) {
    if (!await allMembers(c.tx, c.companyId, [to])) {
      throw new CodedError("HELPDESK_NOT_MEMBER",
        "Not a member of this company");
    }
    const q = await loadQueue(c.tx, c.companyId, t.queueId);
    if (!q.members.includes(to) && c.who.seat !== "manager") {
      throw new CodedError("HELPDESK_NOT_MEMBER",
        "Not a member of this queue; a manager may still assign");
    }
  }
  const status = t.status === "new" && to !== null ? "open" : t.status;
  await c.tx.query(
    `UPDATE helpdesk_tickets SET assignee = $3, status = $4,
       updated_at = $5 WHERE company_id = $1 AND id = $2`,
    [c.companyId, id, to, status, c.at]);
  await say(c, id, "system", "", to === null ? "unassigned" : "assigned",
    to ?? "");
  await audit(c, "ticket-assigned", id);
  return finish(c, id);
}

export async function setStatus(c: Cx, id: string, to: HelpdeskStatus) {
  const t = await workable(c, id);
  if (!MOVED[t.status].includes(to)) {
    throw new CodedError("HELPDESK_BAD_TRANSITION",
      "That status does not follow this one");
  }
  await move(c, t, t.status, to);
  await audit(c, "status-changed", id);
  return finish(c, id);
}

export async function escalateTicket(c: Cx, id: string, to: string,
  why: string) {
  const t = await workable(c, id);
  const reason = clean(why, 300);
  if (reason === "") throw bad("Say why");
  if (!await allMembers(c.tx, c.companyId, [to])) {
    throw new CodedError("HELPDESK_NOT_MEMBER",
      "Not a member of this company");
  }
  await c.tx.query(
    `UPDATE helpdesk_tickets SET escalated_to = $3,
       escalation_reason = $4, updated_at = $5
     WHERE company_id = $1 AND id = $2`,
    [c.companyId, t.id, to, reason, c.at]);
  await say(c, id, "system", "", "escalated", to);
  await audit(c, "ticket-escalated", id);
  return finish(c, id);
}

/** Who may answer the survey: the person the request was for, or a
 * seat that works the ticket. A read-only seat never. */
const mayAnswer = (w: Who, t: HelpdeskTicket): boolean =>
  (t.employeeId !== null && t.employeeId === w.userId) ||
  w.seat === "manager" || w.seat === "agent" || w.seat === "it";

export async function answerSurvey(c: Cx, id: string, score: number,
  comment: string) {
  assertWriter(c.who);
  const t = await loadTicket(c.tx, c.companyId, c.who, id);
  if (t.survey === null || t.survey.score !== null) {
    throw new CodedError("HELPDESK_SURVEY_STATE",
      "There is no open survey on this ticket");
  }
  if (!mayAnswer(c.who, t)) throw notFound();
  const survey = { ...t.survey, score, comment: clean(comment, 400),
    answeredAt: c.at, by: c.userId };
  await c.tx.query(
    `UPDATE helpdesk_tickets SET survey = $3::jsonb, updated_at = $4
     WHERE company_id = $1 AND id = $2`,
    [c.companyId, id, JSON.stringify(survey), c.at]);
  await say(c, id, "system", "", "survey");
  await audit(c, "survey-answered", id);
  return view(c, id);
}

export async function slaView(c: Cx, id: string) {
  const t = await loadTicket(c.tx, c.companyId, c.who, id);
  const r = await clocksNow(c, t);
  const clock = (k: typeof r.clocks.first) => ({ ...k,
    dueAt: k.dueAt === null ? null : isoOfMinute(k.dueAt) });
  return { ticketId: id, policyId: r.policyId, at: c.at,
    first: clock(r.clocks.first), resolve: clock(r.clocks.resolve),
    badge: r.clocks.badge, level: r.level };
}
