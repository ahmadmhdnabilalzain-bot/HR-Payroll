import type { Fils } from "@payroll/engine";
import { approvalItems, verdictOf } from "../demo/approvals";
import type { ItemsData, DutyKind, DutyRole, TrailEntry }
  from "../demo/data/items";
import type { Approval, DemoData, Issue } from "../demo/data/types";
import { isBlocking, runApprovalId, approvalBlockedBy } from "../demo/derive";
import { stepsOn, type ItemStep } from "../demo/item-state";
import type { DemoState, Resolution, Role } from "../demo/state";
import { canSeePay, personFor } from "../demo/time-off";
import { findMoney } from "../ui/moneyScan";
import { inboxNotes, inboxTasks } from "../home/inbox/model";
import { formatDayMonth } from "../i18n/format";
import type { StatusTone } from "../ui/templates";
import { expirySince } from "./since";
import { BANK_CODES, bankItemId, issueItemId } from "./ids";
import type { ItemType } from "./link";
import { anomaly, leave, leaveOfApproval } from "./more";
import { request } from "./requests";

/**
 * The item page as plain data (item1): what an item is, why it
 * happened, how to fix it, who owns it, who is told and its history,
 * read from the data, the demo state and the audit trail. A view only:
 * nothing here changes a count. Resolved against the company with no
 * IBANs entered as well as now, so a fixed item still has its page.
 */

export interface Party {
  role: DutyRole;
  roleText: string;
  personId: string | null;
}

export interface HistoryLine {
  key: string;
  /** ISO date or date and time ("2026-10-27T09:28"). */
  at: string;
  actorId: string | null;
  text: string;
  /** A next step's own words (the note, the question). */
  detail?: string;
  due?: string | null;
  stepId?: string;
}

export type FixAction =
  | { kind: "enter-iban"; employeeId: string }
  | { kind: "resolve"; issueId: string; how: Resolution; label: string }
  | { kind: "reopen"; issueId: string }
  | { kind: "decide"; approval: Approval }
  | { kind: "check-mark"; id: string; employeeId: string }
  | { kind: "check-unmark"; id: string; employeeId: string };

export interface ItemView {
  type: ItemType;
  id: string;
  kind: DutyKind;
  /** "Pay-run issue", "Decision", ... */
  typeLabel: string;
  title: string;
  /** What it is, in one sentence. */
  summary: string;
  status: { word: string; tone: StatusTone };
  open: boolean;
  severity: { word: string; tone: StatusTone } | null;
  /** ISO date it started, and what started it. */
  since: string | null;
  sinceWhat: string;
  days: number | null;
  personId: string | null;
  why: string;
  fix: string[];
  actions: FixAction[];
  owner: Party[];
  informed: Party[];
  history: HistoryLine[];
  previous: HistoryLine[];
  solvedBefore: string | null;
  /** Where the work itself is done, when it has its own screen. */
  context: { label: string; href: string } | null;
  amount: Fils | null;
}

export interface ItemCtx {
  d: DemoData;
  /** The company before any IBAN was entered (a fixed issue's root). */
  base: DemoData;
  s: DemoState;
  items: ItemsData;
}

export const TYPE_LABEL: Record<ItemType, string> = {
  "pay-issue": "Pay-run issue", decision: "Decision", expiry: "Expiry",
  request: "Request", letter: "Letter", task: "Task",
  notification: "Notification", "gov-letter": "Government letter",
  anomaly: "Pay check", "hiring-request": "Hiring request",
  leave: "Leave", expense: "Expense claim", overtime: "Overtime",
  document: "Document",
};

const KIND_OF: Record<ItemType, DutyKind> = {
  "pay-issue": "pay-issue", decision: "pay-sign-off", expiry: "expiry",
  request: "request", letter: "letter", task: "task",
  notification: "notification", "gov-letter": "gov-letter",
  anomaly: "anomaly", "hiring-request": "hiring-request", leave: "leave",
  expense: "expense", overtime: "overtime", document: "document",
};

const APPROVAL_KIND: Record<Approval["kind"], DutyKind> = {
  "pay-run": "pay-sign-off", leave: "leave", expense: "expense",
  overtime: "overtime",
};

export const day = (iso: string): string =>
  formatDayMonth(iso.slice(0, 10), "en");

export function daysBetween(from: string, to: string): number {
  const t = (x: string): number => Date.UTC(Number(x.slice(0, 4)),
    Number(x.slice(5, 7)) - 1, Number(x.slice(8, 10)));
  return Math.round((t(to) - t(from)) / 86400000);
}

const sentences = (text: string): string[] => text.split(/(?<=\.)\s+/)
  .map((x) => x.trim()).filter(Boolean);

/** The item a link really means: one root per thing. */
export function canonical(type: ItemType, id: string, c: ItemCtx):
  { type: ItemType; id: string } {
  const all = [...c.base.issues(), ...c.d.issues()];
  if (type === "pay-issue") {
    const i = all.find((x) => x.id === id || issueItemId(x) === id ||
      `${x.code}:${x.employeeId ?? x.subjectId}` === id);
    if (i?.code === "DOCUMENT_EXPIRING" && i.subjectId !== null) {
      return { type: "expiry", id: i.subjectId };
    }
    return i === undefined ? { type, id } : { type, id: issueItemId(i) };
  }
  if (type === "document" && c.d.documents().some((x) => x.id === id)) {
    return { type: "expiry", id };
  }
  if ((type === "expense" || type === "overtime") &&
    approvalItems(c.d, c.s).some((a) => a.id === id)) {
    return { type: "decision", id };
  }
  if (type === "decision" || type === "leave") {
    const lr = leaveOfApproval(id, c);
    if (lr !== null) return { type: "leave", id: lr };
  }
  if (type === "notification" || type === "task") {
    const src = type === "task"
      ? inboxTasks(c.d, c.s).find((x) => x.id === id)?.source
      : inboxNotes(c.d, c.s).find((x) => x.id === id)?.source;
    const to = src === undefined ? null : sourceItem(src, c);
    if (to !== null) return to;
  }
  return { type, id };
}

/** A task's or a notification's source as an item, when it is one. */
export function sourceItem(src: { kind: string; id: string }, c: ItemCtx):
  { type: ItemType; id: string } | null {
  switch (src.kind) {
    case "document": return { type: "expiry", id: src.id };
    case "approval": return { type: "decision", id: src.id };
    case "hiring": return { type: "hiring-request", id: src.id };
    case "issue": {
      const i = [...c.base.issues(), ...c.d.issues()].find((x) =>
        x.code === src.id || x.id === src.id);
      return i === undefined ? null
        : canonical("pay-issue", i.id, c);
    }
    default: return null;
  }
}

/** Who stands behind a role for this item (null: the role only). */
export function partyOf(role: DutyRole, c: ItemCtx, personId: string | null):
  Party {
  const p = c.d.people.personas();
  const who = role === "hr" ? p.hrId : role === "gm" ? p.gmId
    : role === "it" ? p.itId : role === "employee" ? personId
      : role === "line-manager" && personId !== null
        ? c.d.people.person(personId)?.approverId ?? null : null;
  return { role, roleText: c.items.roleText[role], personId: who };
}

export function parties(kind: DutyKind, c: ItemCtx, personId: string | null,
  amount: Fils | null): { owner: Party[]; informed: Party[] } {
  return { owner: c.items.owners(kind, amount).map((r) =>
    partyOf(r, c, personId)),
  informed: c.items.duty(kind).informed.map((r) =>
    partyOf(r, c, personId)).filter((x) => x.role !== "employee" ||
    x.personId !== null) };
}

/** The trail lines about this item, plus its next steps in full. */
/**
 * A trail line the viewer may read: one that names an amount only when
 * the viewer may see that person's pay (IT and a manager never read a
 * report's salary in a History line).
 */
function readable(e: TrailEntry, c: ItemCtx): boolean {
  if (findMoney(e.summary).length === 0) return true;
  const who = e.subject.personId;
  return who === undefined ? c.s.role === "hr" || c.s.role === "gm"
    : canSeePay(c.d, c.s, who);
}

export function historyOf(type: ItemType, id: string, c: ItemCtx,
  match?: (e: TrailEntry) => boolean): HistoryLine[] {
  const trail = c.items.trail(c.s.auditAdded).filter((e) =>
    !e.action.startsWith("item.") && readable(e, c) &&
    ((e.subject.item?.type === type && e.subject.item.id === id) ||
      (match?.(e) ?? false)));
  const steps = stepsOn(c.s, type, id).map(stepLine(c));
  return [...trail.map((e): HistoryLine => ({ key: `aud-${e.seq}`,
    at: e.at, actorId: e.actorId, text: e.summary })), ...steps]
    .sort((a, b) => a.at.localeCompare(b.at));
}

const STEP_TEXT: Record<ItemStep["kind"], string> = {
  assign: "Task given to", ask: "Question to", remind: "Reminder sent to",
  escalate: "Escalated to", nudge: "Nudged", note: "Note added",
};

function stepLine(c: ItemCtx): (x: ItemStep) => HistoryLine {
  return (x) => ({ key: x.id, stepId: x.id, at: `${x.on}T23:59`,
    actorId: x.byId, due: x.due, detail: x.text,
    text: x.kind === "note" ? STEP_TEXT.note
      : `${STEP_TEXT[x.kind]} ${x.toId === null ? ""
        : c.d.employee(x.toId).name.en}` });
}

/** Other entries about the same person: earlier occurrences. */
export function previousOf(personId: string | null, type: ItemType, id: string,
  c: ItemCtx): HistoryLine[] {
  if (personId === null) return [];
  return c.items.trail(c.s.auditAdded).filter((e) =>
    e.subject.personId === personId && !e.action.startsWith("item.") &&
    readable(e, c) &&
    !(e.subject.item?.type === type && e.subject.item.id === id))
    .slice(-4).reverse().map((e) => ({ key: `prev-${e.seq}`, at: e.at,
      actorId: e.actorId, text: e.summary }));
}

const SETTLES: Partial<Record<ItemType, string[]>> = {
  "pay-issue": ["pay.iban-saved", "pay.issue-reviewed"],
  expiry: ["pay.renewal-started"],
};

/** The last time the same kind of item was settled for someone else. */
function solvedBefore(type: ItemType, id: string, c: ItemCtx):
  string | null {
  const codes = SETTLES[type] ?? [];
  const hit = c.items.trail(c.s.auditAdded).filter((e) =>
    codes.includes(e.action) && e.subject.item?.id !== id).at(-1);
  return hit === undefined ? null : `${hit.summary} (${day(hit.at)})`;
}

const calcAt = (c: ItemCtx): string => c.items.trail([]).find((e) =>
  e.action === "payrun.calculated")?.at ?? c.d.payCalendar().asOf;

function payIssue(id: string, c: ItemCtx): ItemView | null {
  const now = c.d.issues().find((x) => issueItemId(x) === id);
  const was = c.base.issues().find((x) => issueItemId(x) === id);
  const i: Issue | undefined = now ?? was;
  if (i === undefined) return null;
  const asOf = c.d.payCalendar().asOf;
  const bank = BANK_CODES.includes(i.code);
  const settled = c.s.resolved[i.id];
  const fixed = bank && now === undefined;
  const open = !fixed && settled === undefined;
  const person = i.employeeId === null ? null
    : c.d.people.person(i.employeeId);
  const name = person?.name.en ?? "";
  const since = asOf;
  const at = calcAt(c);
  const detected: HistoryLine[] = [
    { key: "detected", at, actorId: null, text: "Flagged by the pay-run " +
      `checks when ${monthWord(c)} was calculated` }];
  const stop = isBlocking(i);
  const actions: FixAction[] = !open ? (bank ? [] : [{ kind: "reopen",
    issueId: i.id }]) : i.fixKind === "enter-iban" && i.employeeId !== null
    ? [{ kind: "enter-iban", employeeId: i.employeeId }]
    : i.fixKind === "review" ? [{ kind: "resolve", issueId: i.id,
      how: "reviewed", label: "Mark reviewed" }] : [];
  return { type: "pay-issue", id, kind: "pay-issue",
    typeLabel: TYPE_LABEL["pay-issue"], title: bank && name !== ""
      ? `${i.title.en}: ${name}` : i.title.en,
    summary: stop ? "It holds the whole pay run until it is fixed: " +
      "no partial run is sent." : "It does not hold the run; HR checks " +
      "it before sign-off.",
    status: fixed ? { word: "Fixed", tone: "done" }
      : settled === "reviewed" ? { word: "Reviewed", tone: "done" }
        : settled === "renewal" ? { word: "Renewal started", tone: "done" }
          : stop ? { word: "Stops pay", tone: "stop" }
            : { word: "To check", tone: "warn" }, open,
    severity: stop ? { word: "Stops pay", tone: "stop" }
      : i.severity === "info" ? { word: "Note", tone: "neutral" }
        : { word: "Check", tone: "warn" },
    since, sinceWhat: `Flagged when ${monthWord(c)} was calculated`,
    days: daysBetween(since, asOf), personId: i.employeeId,
    why: i.reason.en,
    fix: sentences(i.suggestedFix.en), actions,
    ...parties("pay-issue", c, i.employeeId, null),
    history: [...detected, ...historyOf("pay-issue", id, c, (e) =>
      e.subject.kind === "issue" && e.subject.id === i.id)]
      .sort((a, b) => a.at.localeCompare(b.at)),
    previous: previousOf(i.employeeId, "pay-issue", id, c),
    solvedBefore: solvedBefore("pay-issue", id, c),
    context: c.s.role === "hr" || c.s.role === "gm"
      ? { label: "Open the Fix step", href: "#/pay-run/fix" } : null,
    amount: null };
}

const monthWord = (c: ItemCtx): string => {
  const m = c.d.headline().runMonth;
  return new Intl.DateTimeFormat("en-AE", { month: "long",
    timeZone: "UTC" }).format(Date.UTC(Number(m.slice(0, 4)),
    Number(m.slice(5, 7)) - 1, 1));
};

function decision(id: string, c: ItemCtx): ItemView | null {
  const a = approvalItems(c.d, c.s).find((x) => x.id === id);
  if (a === undefined) return null;
  const v = verdictOf(c.s, a);
  const kind = APPROVAL_KIND[a.kind];
  const checker = c.d.employee(a.checkerId).name.en;
  const maker = c.d.employee(a.makerId).name.en;
  const held = a.id === runApprovalId(c.d) &&
    approvalBlockedBy(c.d, c.s).length > 0;
  const asOf = c.d.payCalendar().asOf;
  const who = a.employeeId === null ? null : c.d.employee(a.employeeId);
  const p = parties(kind, c, a.employeeId, a.amountFils);
  const what = a.kind === "pay-run" ? a.title.en
    : `${a.title.en}${who === null ? "" : `, ${who.name.en}`}`;
  return { type: "decision", id, kind, typeLabel: TYPE_LABEL.decision,
    title: what, summary: `${maker} sent this to ${checker} on ` +
      `${day(a.requestedOn)}; ${checker} decides.`,
    status: v === "approve" ? { word: a.kind === "leave" ? "Booked"
      : "Signed off", tone: "done" } : v === "decline"
      ? { word: "Declined", tone: "neutral" } : held
        ? { word: "Not sent yet", tone: "warn" }
        : { word: `Waiting for ${checker}`, tone: "warn" },
    open: v === undefined, severity: null, since: a.requestedOn,
    sinceWhat: `Asked on ${day(a.requestedOn)}`,
    days: daysBetween(a.requestedOn, asOf), personId: a.employeeId,
    why: held ? "The run goes to the General manager only once every " +
      "payslip has a bank account that passes its check." : `${maker} ` +
      `asked for it; the rule is that ${checker} signs, never the ` +
      "person who asked.",
    fix: v !== undefined ? ["Decided. Undo is on the decision itself."]
      : held ? ["HR enters the missing bank details.",
        "Then the run reaches the General manager to sign off."]
        : [a.kind === "pay-run" ? `${checker} signs off on the pay ` +
          "run's Sign off step." : `${checker} signs off or declines.`],
    // The pay run is signed on its own step (the signature moment).
    actions: v === undefined && !held && a.kind !== "pay-run"
      ? [{ kind: "decide", approval: a }] : [],
    owner: [{ ...(p.owner[0] ?? partyOf("gm", c, null)),
      personId: a.checkerId }], informed: p.informed,
    history: historyOf("decision", id, c),
    previous: previousOf(a.employeeId, "decision", id, c),
    solvedBefore: null, context: a.kind === "pay-run"
      ? { label: "Open the pay run", href: "#/pay-run/approve" } : null,
    amount: a.amountFils };
}

function expiry(id: string, c: ItemCtx): ItemView | null {
  const x = c.d.documents().find((y) => y.id === id);
  if (x === undefined) return null;
  const issue = c.d.issues().find((i) => i.subjectId === id);
  const settled = issue === undefined ? undefined : c.s.resolved[issue.id];
  const name = c.d.employee(x.employeeId).name.en;
  const kind = x.kind.en.replace(/\s*\(masked\)/, "");
  const asOf = c.d.payCalendar().asOf;
  const near = x.daysLeft <= 30;
  const since = expirySince(x.expiresOn, x.daysLeft, asOf);
  return { type: "expiry", id, kind: "expiry", typeLabel: TYPE_LABEL.expiry,
    title: `${kind}: ${name}`, summary: `${name}'s ${kind.toLowerCase()} ` +
      `expires on ${day(x.expiresOn)}, in ${x.daysLeft} days.`,
    status: settled === "renewal" ? { word: "Renewal started",
      tone: "done" } : near ? { word: "Expires soon", tone: "warn" }
      : { word: "In date", tone: "ok" }, open: settled === undefined && near,
    severity: near ? { word: "Check", tone: "warn" } : null, since,
    sinceWhat: near ? "On the 30-day expiry list" : "Tracked",
    days: daysBetween(since, asOf), personId: x.employeeId,
    why: near ? `It falls inside the 30-day window HR watches, so the ` +
      "renewal has to start before the date passes." : "It is in date; " +
      "it shows here so HR sees it coming.",
    fix: issue === undefined ? ["Nothing to do yet."]
      : sentences(issue.suggestedFix.en),
    actions: issue === undefined ? [] : settled === undefined
      ? [{ kind: "resolve", issueId: issue.id, how: "renewal",
        label: "Start renewal" }] : [{ kind: "reopen", issueId: issue.id }],
    ...parties("expiry", c, x.employeeId, null),
    history: [{ key: "flagged", at: since, actorId: null,
      text: near ? `On the 30-day expiry list (expires ${day(
        x.expiresOn)})` : "Expiry date recorded" },
    ...historyOf("expiry", id, c, (e) => issue !== undefined &&
      e.subject.kind === "issue" && e.subject.id === issue.id)],
    previous: previousOf(x.employeeId, "expiry", id, c),
    solvedBefore: solvedBefore("expiry", id, c),
    context: c.s.role === "hr" || c.s.role === "gm"
      ? { label: "Open documents expiring", href: "#/reports/documents" }
      : c.s.role === "employee" ? { label: "Open my documents",
        href: "#/me/documents" } : null, amount: null };
}


/** A task, notification or any other item: what the data says of it. */
function generic(type: ItemType, id: string, c: ItemCtx): ItemView | null {
  const task = type === "task"
    ? inboxTasks(c.d, c.s).find((x) => x.id === id) : undefined;
  const note = type === "notification"
    ? inboxNotes(c.d, c.s).find((x) => x.id === id) : undefined;
  const notice = type === "notification" && note === undefined
    ? c.d.home.notices(c.s.role).find((x) => x.id === id) : undefined;
  const hire = type === "hiring-request"
    ? c.d.hiring.requests().find((x) => x.id === id) : undefined;
  const history = historyOf(type, id, c);
  const label = c.items.trail(c.s.auditAdded).filter((e) =>
    e.subject.item?.type === type && e.subject.item.id === id).at(-1)
    ?.subject;
  const title = task?.title ?? note?.title ?? notice?.title ??
    (hire === undefined ? null : `Hiring request, ${hire.title}`) ??
    label?.label ?? null;
  if (title === null) return null;
  const asOf = c.d.payCalendar().asOf;
  const personId = task?.subjectEmployeeId ?? label?.personId ?? null;
  const since = task === undefined ? note?.createdOn.iso ??
    notice?.postedOn.iso ??
    history[0]?.at.slice(0, 10) ?? null : asOf;
  const kind = KIND_OF[type];
  const p = parties(kind, c, personId, null);
  const owner = task !== undefined ? [{ ...partyOf("employee", c, null),
    roleText: "the task's owner", personId: task.assigneeId }]
    : notice !== undefined ? [{ ...partyOf("employee", c, null),
      roleText: "posted it", personId: notice.postedBy.employeeId }]
      : p.owner;
  const href = task?.screenHref ?? note?.screenHref ?? null;
  return { type, id, kind, typeLabel: TYPE_LABEL[type], title,
    summary: task?.detail ?? note?.body ?? notice?.body ?? title,
    status: task !== undefined ? (task.done ? { word: "Done",
      tone: "done" } : { word: task.dueText || "Open", tone: "warn" })
      : note !== undefined ? { word: note.unread ? "Unread" : "Read",
        tone: "neutral" } : { word: "Open", tone: "neutral" },
    open: task === undefined || !task.done, severity: null, since,
    sinceWhat: since === null ? "" : `Since ${day(since)}`,
    days: since === null ? null : daysBetween(since.slice(0, 10), asOf),
    personId, why: task?.detail ?? note?.body ?? (notice === undefined
      ? undefined : `A notice for ${notice.audienceText}.`) ??
      "As recorded in the " +
      "audit trail below.", fix: href === null ? [] : ["Open it where " +
      "the work is done."], actions: [], owner, informed: p.informed,
    history, previous: previousOf(personId, type, id, c),
    solvedBefore: null,
    context: href === null ? null : { label: "Open where it is done",
      href }, amount: null };
}

export function itemView(type: ItemType, id: string, c: ItemCtx):
  ItemView | null {
  const to = canonical(type, id, c);
  const v = to.type === "pay-issue" ? payIssue(to.id, c)
    : to.type === "decision" ? decision(to.id, c)
      : to.type === "expiry" ? expiry(to.id, c)
        : to.type === "leave" ? leave(to.id, c)
          : to.type === "anomaly" ? anomaly(to.id, c)
            : to.type === "request" ? request(to.id, c) ??
              generic(to.type, to.id, c) : generic(to.type, to.id, c);
  // Opened from a task or a notification: its own screen is the place
  // the work is done for this viewer (the employee's own documents).
  const from = type === "task"
    ? inboxTasks(c.d, c.s).find((x) => x.id === id)?.screenHref
    : type === "notification"
      ? inboxNotes(c.d, c.s).find((x) => x.id === id)?.screenHref
      : undefined;
  if (v === null) return null;
  // An entry already in History is not an earlier occurrence.
  const seen = new Set(v.history.map((h) => h.key.replace(/^aud-/, "")));
  const out = { ...v, previous: v.previous.filter((p) =>
    !seen.has(p.key.replace(/^prev-/, ""))) };
  return from === undefined || from === null || to.type === type ? out
    : { ...out, context: { label: "Open where it is done", href: from } };
}

const PAY_KINDS = new Set<DutyKind>(["pay-issue", "pay-sign-off",
  "expense", "overtime", "anomaly", "bonus", "commission"]);

/**
 * Who may open the item: HR and the GM see every item; the IT manager
 * never sees pay; a manager sees their own and their team's; an
 * employee sees their own.
 */
export function mayView(v: ItemView, role: Role, c: ItemCtx,
  from?: { type: ItemType; id: string }): boolean {
  if (role === "hr" || role === "gm") return true;
  const me = personFor(c.d, role);
  if (role === "it" && PAY_KINDS.has(v.kind)) return false;
  // Anything in the viewer's own tasks, bell or notices is theirs.
  if (from !== undefined && inOwnInbox(from, c)) return true;
  if (v.owner.some((o) => o.personId === me)) return true;
  if (v.personId === null) return false;
  if (v.personId === me) return true;
  return role === "manager" &&
    c.d.people.person(v.personId)?.approverId === me;
}

/** The ref is one of the viewer's own tasks, notifications or notices. */
function inOwnInbox(r: { type: ItemType; id: string }, c: ItemCtx):
  boolean {
  if (r.type === "task") return inboxTasks(c.d, c.s).some((x) =>
    x.id === r.id);
  if (r.type !== "notification") return false;
  return inboxNotes(c.d, c.s).some((x) => x.id === r.id) ||
    c.d.home.notices(c.s.role).some((x) => x.id === r.id);
}
