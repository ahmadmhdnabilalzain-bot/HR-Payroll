import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import { nextTaskId } from "../demo/tasks-state";
import type { GrantId } from "../nav/seats";
import { deskAccess, mayManage, mayOpen, mayWork, seatOfState,
  type DeskAccess,
  type Seat } from "./access";
import type { DeskAction } from "./actions";
import { dayOf } from "./clock";
import { PRIORITIES } from "./model";
import type { DeskSlice, DeskState, Message, MessageKind, Status, Ticket,
  World } from "./model";
import { visitPort } from "./ports";
import { pickAssignee, raise, readMail, routePriority, routeQueue }
  from "./rules";
import { levelOf } from "./sla";
import { clean, cleanBody, emailOk, isMinute, mk, pad, put, refOf }
  from "./util";
import { policyOf, queueOf, ticketByRef, ticketOf, world } from "./world";

export { DESK_TYPES } from "./actions";
export type { DeskAction } from "./actions";

/** The state plus the seat the signed-in person holds. */
export type DeskHost = DeskSlice & { role: Seat["role"];
  meId?: string | null;
  seatGrants: readonly GrantId[]; readOnly: boolean; nextTask: number };

type A<T extends DeskAction["type"]> = Extract<DeskAction, { type: T }>;

interface Cx { d: DeskState; w: World; acc: DeskAccess;
  /** Is `by` the signed-in person? (Checked when the session knows.) */
  me(by: string): boolean }

const MAX = { subject: 160, body: 4000, name: 120, note: 4000 };

function say(d: DeskState, t: Ticket, kind: MessageKind, by: string,
  at: number, text: string, key = "", arg = "", cannedId: string | null =
  null): void {
  const m: Message = { id: mk(d, "msg"), ticketId: t.id, kind, by, at,
    text, key, arg, cannedId };
  d.messages = [...d.messages, m];
}

const sys = (c: Cx, t: Ticket, by: string, at: number, key: string,
  arg = ""): void => say(c.d, t, "system", by, at, "", key, arg);

/** Save a changed ticket (seeded rows are copied into the state). */
const save = (c: Cx, t: Ticket): void => {
  c.d.tickets = put(c.d.tickets, t);
  c.w.tickets = put(c.w.tickets, t);
};

/** Automatic escalation: a ticket whose SLA clock reached a warning, a
 * breach or a long breach is marked, noted on its thread and, at the
 * breach, raised one priority step. Runs after every step, on the same
 * minute, so it is the same on a replay. */
function sweep(c: Cx, at: number): void {
  // Only tickets that live in the state (made in the demo, or acted on:
  // a seeded ticket joins when someone touches it). The seeded rows are
  // for the pages; they show their live clocks without being rewritten.
  const own = new Set(c.d.tickets.map((t) => t.id));
  for (const t of c.w.tickets.filter((x) => own.has(x.id))) {
    const pol = policyOf(c.w, t);
    const lvl = levelOf(t, pol, c.d.settings, at);
    if (lvl <= t.autoLevel) continue;
    let n: Ticket = { ...t, autoLevel: lvl };
    if (lvl >= 2 && t.autoLevel < 2) n = { ...n, priority: raise(t.priority)
    };
    save(c, n);
    sys(c, n, "", at, `auto${String(lvl)}`);
  }
}

const mayTouch = (c: Cx, t: Ticket): boolean =>
  t.kind === "staff" || c.acc !== "it";

function workOk(c: Cx, t: Ticket | undefined): t is Ticket {
  return t !== undefined && mayWork(c.acc) && mayTouch(c, t) &&
    t.status !== "closed";
}

function create(c: Cx, a: A<"hd-ticket-create">): boolean {
  const x = a.draft;
  const subject = clean(x.subject, MAX.subject);
  const body = cleanBody(x.body, MAX.body);
  if (subject === "" || body === "" || !isMinute(a.at)) return false;
  if (!["customer", "staff"].includes(x.kind) ||
    !["email", "web", "manual", "staff"].includes(x.channel) ||
    (x.priority !== null && !PRIORITIES.includes(x.priority))) return false;
  if (!emailOk(clean(x.requesterEmail, 120))) return false;
  // A requester may open a staff ticket; opening a customer ticket
  // takes an agent (manual, e-mail in, web form entry).
  if (x.kind === "customer" && !mayOpen(c.acc, "customer")) return false;
  if (x.kind === "staff" && (c.acc === "read")) return false;
  const text = `${subject} ${body}`;
  const route = x.queueId === null
    ? routeQueue(text, x.kind, c.w.queues)
    : { queueId: x.queueId, why: "chosen" };
  const q = route === null ? undefined : queueOf(c.w, route.queueId);
  if (q === undefined || q.kind !== x.kind) return false;
  const asRequester = c.acc === "requester";
  if (asRequester && !c.me(a.by)) return false;
  const pr = x.priority === null || asRequester ? routePriority(text)
    : { priority: x.priority, why: "chosen" };
  const to = pickAssignee(q, c.w.tickets);
  const n = c.d.next.ticket;
  const t: Ticket = { id: `tk-${pad(n)}`, ref: refOf(n), subject, body,
    channel: x.channel, kind: x.kind, queueId: q.id,
    priority: pr.priority, status: to === null ? "new" : "open",
    category: clean(x.category, 60),
    requesterName: clean(x.requesterName, MAX.name),
    requesterEmail: clean(x.requesterEmail, 120),
    customerRef: clean(x.customerRef, 60),
    employeeId: asRequester ? a.by : x.employeeId,
    assignee: to, createdAt: a.at, firstResponseAt: null,
    resolvedAt: null, closedAt: null, pauses: [], autoLevel: 0,
    escalatedTo: null, escalationReason: "", survey: null, taskId: null,
    visitId: null, relatedTo: null,
    routedBy: `${route?.why ?? "chosen"}|${pr.why}` };
  c.d.next.ticket += 1;
  c.d.tickets = [...c.d.tickets, t];
  c.w.tickets = [...c.w.tickets, t];
  say(c.d, t, "customer", a.by, a.at, body);
  if (to !== null) {
    sys(c, t, a.by, a.at, "assigned", to);
    if (q.auto === "round-robin") {
      const nq = { ...q, last: to };
      c.d.queues = put(c.d.queues, nq);
      c.w.queues = put(c.w.queues, nq);
    }
  }
  return true;
}

function emailIn(c: Cx, a: A<"hd-email-in">): boolean {
  if (!mayWork(c.acc) || !isMinute(a.at)) return false;
  const m = { from: clean(a.from, 120), fromName: clean(a.fromName,
    MAX.name), subject: clean(a.subject, MAX.subject),
  body: cleanBody(a.body, MAX.body) };
  const v = readMail(m);
  if (v.kind === "ignored") return false;
  if (v.kind === "reply") {
    const t = ticketByRef(c.w, v.ref);
    if (t !== undefined && t.kind === "customer" &&
      t.status !== "closed" && mayTouch(c, t)) {
      return customerSays(c, t, m.body === "" ? m.subject : m.body, a);
    }
    const from = t === undefined ? null : t.id;
    return create(c, { ...a, type: "hd-ticket-create", draft: {
      subject: m.subject, body: m.body === "" ? m.subject : m.body,
      channel: "email", kind: "customer", queueId: null, priority: null,
      requesterName: m.fromName, requesterEmail: m.from, customerRef: "",
      employeeId: null, category: "" } }) &&
      relate(c, from);
  }
  return create(c, { ...a, type: "hd-ticket-create", draft: {
    subject: m.subject, body: m.body === "" ? m.subject : m.body,
    channel: "email", kind: "customer", queueId: null, priority: null,
    requesterName: m.fromName, requesterEmail: m.from, customerRef: "",
    employeeId: null, category: "" } });
}

/** Link the ticket just made to the closed one it follows up. */
function relate(c: Cx, from: string | null): boolean {
  const t = c.d.tickets[c.d.tickets.length - 1];
  if (t !== undefined && from !== null) save(c, { ...t, relatedTo: from });
  return true;
}

/** A customer writes on a ticket (an e-mail, or the demo form). */
function customerSays(c: Cx, t: Ticket, text: string,
  a: { by: string; at: number }): boolean {
  const body = cleanBody(text, MAX.body);
  if (body === "" || t.status === "closed") return false;
  let n = t;
  const reopen = t.status === "resolved";
  if (t.status === "pending" || reopen) {
    n = { ...n, status: "open", resolvedAt: reopen ? null : n.resolvedAt,
      pauses: n.pauses.map((p) => p.to === null ? { ...p, to: a.at } : p) };
  }
  save(c, n);
  say(c.d, n, "customer", a.by, a.at, body);
  if (reopen) sys(c, n, a.by, a.at, "reopened-by-reply");
  return true;
}

function reply(c: Cx, a: A<"hd-ticket-reply">): boolean {
  const t = ticketOf(c.w, a.id);
  const text = cleanBody(a.text, MAX.body);
  if (!workOk(c, t) || text === "" || !isMinute(a.at)) return false;
  if (!["open", "pending", "resolved"].includes(a.then)) return false;
  if (a.then !== t.status && t.status !== "new" &&
    !ALLOWED[t.status].includes(a.then)) return false;
  let n: Ticket = { ...t, firstResponseAt: t.firstResponseAt ?? a.at,
    status: t.status === "new" ? "open" : t.status };
  if (n.assignee === null) n = { ...n, assignee: a.by };
  say(c.d, n, "reply", a.by, a.at, text, "", "", a.cannedId);
  return move(c, n, a.then, a);
}

/** Apply a status change with its clock effects. */
function move(c: Cx, t: Ticket, to: Status, a: { by: string; at: number }):
  boolean {
  let n: Ticket = { ...t };
  const paused = n.pauses.some((p) => p.to === null);
  if (to === "pending" && !paused) {
    n = { ...n, pauses: [...n.pauses, { from: a.at, to: null }] };
  }
  if (to !== "pending" && paused) {
    n = { ...n, pauses: n.pauses.map((p) => p.to === null
      ? { ...p, to: a.at } : p) };
  }
  if (to === "resolved") {
    n = { ...n, resolvedAt: t.status === "resolved" ? t.resolvedAt : a.at,
      firstResponseAt: n.firstResponseAt ?? a.at };
  } else if (to !== "closed" && t.resolvedAt !== null) {
    n = { ...n, resolvedAt: null };
  }
  if (to === "closed") {
    n = { ...n, closedAt: a.at, survey: { askedAt: a.at, score: null,
      comment: "", answeredAt: null, by: "" } };
  }
  n = { ...n, status: to };
  save(c, n);
  if (to !== t.status) sys(c, n, a.by, a.at, `status-${to}`);
  return true;
}

const ALLOWED: Record<Status, readonly Status[]> = {
  new: ["open", "pending", "resolved"], open: ["pending", "resolved"],
  pending: ["open", "resolved"], resolved: ["open", "closed"], closed: [] };

function status(c: Cx, a: A<"hd-ticket-status">): boolean {
  const t = ticketOf(c.w, a.id);
  if (!workOk(c, t) || !ALLOWED[t.status].includes(a.status) ||
    !isMinute(a.at)) return false;
  return move(c, t, a.status, a);
}

function assign(c: Cx, a: A<"hd-ticket-assign">): boolean {
  const t = ticketOf(c.w, a.id);
  if (!workOk(c, t)) return false;
  const q = queueOf(c.w, t.queueId);
  if (a.to !== null && q !== undefined && !q.members.includes(a.to) &&
    !mayManage(c.acc)) return false;
  save(c, { ...t, assignee: a.to, status: t.status === "new" &&
    a.to !== null ? "open" : t.status });
  sys(c, t, a.by, a.at, a.to === null ? "unassigned" : "assigned",
    a.to ?? "");
  return true;
}

function queue(c: Cx, a: A<"hd-ticket-queue">): boolean {
  const t = ticketOf(c.w, a.id);
  const q = queueOf(c.w, a.queueId);
  if (!workOk(c, t) || q === undefined || q.kind !== t.kind ||
    q.id === t.queueId) return false;
  const keep = t.assignee !== null && q.members.includes(t.assignee);
  save(c, { ...t, queueId: q.id, assignee: keep ? t.assignee : null,
    status: !keep && t.status === "open" ? "new" : t.status });
  sys(c, t, a.by, a.at, "queue", q.id);
  return true;
}

function priority(c: Cx, a: A<"hd-ticket-priority">): boolean {
  const t = ticketOf(c.w, a.id);
  if (!workOk(c, t) || t.priority === a.priority ||
    !PRIORITIES.includes(a.priority) || !isMinute(a.at)) return false;
  save(c, { ...t, priority: a.priority });
  sys(c, t, a.by, a.at, "priority", a.priority);
  return true;
}

function note(c: Cx, a: A<"hd-ticket-note">): boolean {
  const t = ticketOf(c.w, a.id);
  const text = cleanBody(a.text, MAX.note);
  if (t === undefined || !mayWork(c.acc) || !mayTouch(c, t) || text === "")
    return false;
  say(c.d, t, "note", a.by, a.at, text);
  return true;
}

function escalate(c: Cx, a: A<"hd-ticket-escalate">): boolean {
  const t = ticketOf(c.w, a.id);
  const reason = clean(a.reason, 300);
  if (!workOk(c, t) || reason === "" || a.to === "") return false;
  save(c, { ...t, escalatedTo: a.to, escalationReason: reason });
  sys(c, t, a.by, a.at, "escalated", a.to);
  return true;
}

function survey(c: Cx, a: A<"hd-survey-answer">): boolean {
  const t = ticketOf(c.w, a.id);
  if (t === undefined || t.survey === null || t.survey.score !== null ||
    !Number.isInteger(a.score) || a.score < 1 || a.score > 5) return false;
  if (c.acc === "read" || !isMinute(a.at)) return false;
  const own = t.employeeId !== null && t.employeeId === a.by &&
    c.me(a.by);
  if (!own && !(mayWork(c.acc) && mayTouch(c, t))) return false;
  save(c, { ...t, survey: { ...t.survey, score: a.score,
    comment: clean(a.comment, 400), answeredAt: a.at, by: a.by } });
  sys(c, t, a.by, a.at, "survey");
  return true;
}

function handoffTask(c: Cx, a: A<"hd-handoff-task">, s: DeskHost): boolean {
  const t = ticketOf(c.w, a.id);
  const title = clean(a.title, 160);
  if (!workOk(c, t) || t.taskId !== null || title === "" ||
    a.assignee === "" || !/^\d{4}-\d{2}-\d{2}$/.test(a.due)) return false;
  save(c, { ...t, taskId: nextTaskId(s as never) });
  sys(c, t, a.by, a.at, "task", a.assignee);
  return true;
}

function visitRequest(c: Cx, a: A<"hd-visit-request">): boolean {
  const t = ticketOf(c.w, a.id);
  const site = clean(a.site, 200);
  if (!workOk(c, t) || t.kind !== "customer" || t.visitId !== null ||
    site === "" || a.from > a.to) return false;
  const port = visitPort();
  const viaPort = port !== null && port.available();
  const id = viaPort ? port.request({ ticketId: t.id, site, from: a.from,
    to: a.to }).visitId : mk(c.d, "visit");
  c.d.visits = put(c.d.visits, { id, ticketId: t.id, site, from: a.from,
    to: a.to, note: clean(a.note, 300), state: "requested",
    assignee: null, by: a.by, at: a.at });
  save(c, { ...t, visitId: id });
  sys(c, t, a.by, a.at, "visit");
  return true;
}

function visitSet(c: Cx, a: A<"hd-visit-set">): boolean {
  const v = world(c.d).visits.find((x) => x.id === a.id);
  if (v === undefined || !mayWork(c.acc) || !isMinute(a.at) ||
    !["requested", "booked", "done", "declined"].includes(a.state) ||
    (a.state === "booked" && a.assignee === null)) return false;
  // A decline is recorded only with its reason; another state keeps none.
  if (a.state === "declined" && !isDeclineReason(a.reason)) return false;
  const t = ticketOf(c.w, v.ticketId);
  if (t === undefined || !mayTouch(c, t)) return false;
  const { declineReason: _was, ...rest } = v;
  c.d.visits = put(c.d.visits, { ...rest, state: a.state,
    assignee: a.assignee, ...(a.state === "declined" && isDeclineReason(
      a.reason) ? { declineReason: cleanReason(a.reason) } : {}) });
  sys(c, t, a.by, a.at, `visit-${a.state}`, a.assignee ?? "");
  return true;
}

function manage(c: Cx, a: DeskAction): boolean {
  if (!mayManage(c.acc)) return false;
  switch (a.type) {
    case "hd-canned-save": {
      const x = a.canned;
      if (clean(x.title.en, 80) === "" || clean(x.text.en, 2000) === "")
        return false;
      const id = x.id === "" ? mk(c.d, "canned") : x.id;
      c.d.canned = put(c.d.canned, { ...x, id,
        title: { en: clean(x.title.en, 80), ar: clean(x.title.ar, 80) },
        text: { en: cleanBody(x.text.en, 2000),
          ar: cleanBody(x.text.ar, 2000) } });
      return true;
    }
    case "hd-canned-remove": {
      const x = c.w.canned.find((y) => y.id === a.id);
      if (x === undefined) return false;
      c.d.canned = put(c.d.canned, { ...x, title: { en: "", ar: "" } });
      return true;
    }
    case "hd-article-save": {
      const x = a.article;
      if (clean(x.title.en, 120) === "" || cleanBody(x.body.en, 4000) === "")
        return false;
      const id = x.id === "" ? mk(c.d, "article") : x.id;
      c.d.articles = put(c.d.articles, { ...x, id,
        title: { en: clean(x.title.en, 120), ar: clean(x.title.ar, 120) },
        body: { en: cleanBody(x.body.en, 4000),
          ar: cleanBody(x.body.ar, 4000) },
        tags: x.tags.map((t) => clean(t, 30).toLowerCase())
          .filter((t) => t !== "").slice(0, 12),
        updatedOn: dayOf(a.at) });
      return true;
    }
    case "hd-article-publish": {
      const x = c.w.articles.find((y) => y.id === a.id);
      if (x === undefined) return false;
      c.d.articles = put(c.d.articles, { ...x, published: a.published,
        updatedOn: dayOf(a.at) });
      return true;
    }
    case "hd-queue-save": {
      const x = a.queue;
      if (clean(x.name.en, 60) === "" || x.members.length === 0 ||
        !x.members.includes(x.lead)) return false;
      if (!c.w.policies.some((p) => p.id === x.policyId)) return false;
      const id = x.id === "" ? mk(c.d, "queue") : x.id;
      c.d.queues = put(c.d.queues, { ...x, id, name: {
        en: clean(x.name.en, 60), ar: clean(x.name.ar, 60) },
      keywords: x.keywords.map((k) => clean(k, 30).toLowerCase())
        .filter((k) => k !== "").slice(0, 30) });
      return true;
    }
    case "hd-policy-save": {
      const x = a.policy;
      const ok = PRIORITIES.every((k) => x.targets[k] !== undefined) &&
        Object.values(x.targets).every((t) =>
        Number.isInteger(t.firstMin) && Number.isInteger(t.resolveMin) &&
        t.firstMin > 0 && t.resolveMin >= t.firstMin &&
        t.resolveMin <= 60 * 24 * 60);
      if (!ok || clean(x.name.en, 60) === "") return false;
      const id = x.id === "" ? mk(c.d, "policy") : x.id;
      c.d.policies = put(c.d.policies, { ...x, id, name: {
        en: clean(x.name.en, 60), ar: clean(x.name.ar, 60) } });
      return true;
    }
    case "hd-settings-set": {
      const x = a.settings;
      const ok = x.workDays.length > 0 && x.workDays.every((n) =>
        Number.isInteger(n) && n >= 0 && n <= 6) && x.startMin >= 0 &&
        x.endMin <= 1440 && x.startMin < x.endMin && x.warnPct >= 10 &&
        x.warnPct <= 95;
      if (!ok) return false;
      c.d.settings = { ...x, workDays: [...new Set(x.workDays)]
        .sort((p, q) => p - q) };
      return true;
    }
    default: return false;
  }
}

function run(c: Cx, a: DeskAction, s: DeskHost): boolean {
  switch (a.type) {
    case "hd-ticket-create": return create(c, a);
    case "hd-email-in": return emailIn(c, a);
    case "hd-ticket-assign": return assign(c, a);
    case "hd-ticket-queue": return queue(c, a);
    case "hd-ticket-priority": return priority(c, a);
    case "hd-ticket-reply": return reply(c, a);
    case "hd-ticket-note": return note(c, a);
    case "hd-ticket-status": return status(c, a);
    case "hd-ticket-escalate": return escalate(c, a);
    case "hd-customer-message": {
      const t = ticketOf(c.w, a.id);
      if (t === undefined) return false;
      // An agent records it; a staff requester writes on their own ticket.
      const own = t.kind === "staff" && t.employeeId === a.by &&
        c.acc !== "read" && c.me(a.by);
      return (own || (mayWork(c.acc) && mayTouch(c, t))) &&
        customerSays(c, t, a.text, a);
    }
    case "hd-survey-answer": return survey(c, a);
    case "hd-handoff-task": return handoffTask(c, a, s);
    case "hd-visit-request": return visitRequest(c, a);
    case "hd-visit-set": return visitSet(c, a);
    case "hd-article-vote": {
      const x = c.w.articles.find((y) => y.id === a.id);
      if (x === undefined || !x.published || c.acc === "read" ||
        (c.acc === "requester" && x.audience === "customers")) return false;
      c.d.articles = put(c.d.articles, a.helpful
        ? { ...x, helpful: x.helpful + 1 }
        : { ...x, notHelpful: x.notHelpful + 1 });
      return true;
    }
    case "hd-clock-advance":
      if (!mayWork(c.acc) || !Number.isInteger(a.minutes) ||
        a.minutes < 1 || a.minutes > 7 * 1440) return false;
      c.d.clockOffset += a.minutes;
      return true;
    case "hd-clock-reset":
      if (!mayWork(c.acc) || c.w.tickets.some((t) => t.autoLevel > 0 &&
        c.d.tickets.some((y) => y.id === t.id))) return false;
      c.d.clockOffset = 0;
      return true;
    default: return manage(c, a);
  }
}

/** The helpdesk reducer. Every write checks the seat first; a step that
 * is not allowed or not valid changes nothing. */
export function reduceDesk<S extends DeskHost>(s: S, a: DeskAction): S {
  const d: DeskState = { ...s.helpdesk, next: { ...s.helpdesk.next } };
  const c: Cx = { d, w: world(d), acc: deskAccess(seatOfState(s)),
    me: (by) => s.meId === null || s.meId === undefined || by === s.meId };
  if (!run(c, a, s)) return s;
  sweep(c, a.at);
  return { ...s, helpdesk: d };
}

/** The task the hand-off makes, for the effect (wiring through tasks). */
export const handoffTaskId = (s: DeskHost): string => nextTaskId(s as never);
