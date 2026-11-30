import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../kernel/define";
import { meOf } from "../payrun/flow/view";
import { deskAccess, mayWork, seatOfState } from "./access";
import { nowOf } from "./clock";
import type { Ticket } from "./model";
import { clocksOf } from "./sla";
import { isOpen, policyOf, world } from "./world";

/**
 * What waits for a person in the helpdesk, and the bell and To-do rows
 * that follow. One selector read by the navigation counts, the To-do and
 * the bell, so they agree. Only tickets made in the demo count (the
 * seeded ones are for the pages: the sample company's Home counts must
 * not move). Titles and links hold no message text and no address.
 */
export interface Waiting { mine: Ticket[]; warn: Ticket[]; late: Ticket[];
  unassigned: Ticket[];
  /** The escalation chain: tickets escalated to this person by hand,
   * those past their limit in a queue they lead, and, for the General
   * manager, those well past it (level 3). */
  escalated: Ticket[] }

const NONE: Waiting = { mine: [], warn: [], late: [], unassigned: [],
  escalated: [] };

export function waitingFor(d: DemoData, s: DemoState, me: string): Waiting {
  const seat = seatOfState(s);
  const acc = deskAccess(seat);
  if (!mayWork(acc)) return NONE;
  const w = world(s.helpdesk);
  const now = nowOf(d.payCalendar().asOf, s.helpdesk.clockOffset);
  const made = new Set(s.helpdesk.tickets.map((t) => t.id));
  const mine = w.tickets.filter((t) => made.has(t.id) && isOpen(t) &&
    t.assignee === me && (acc !== "it" || t.kind === "staff"));
  const badge = (t: Ticket) => clocksOf(t, policyOf(w, t),
    s.helpdesk.settings, now).badge;
  const leads = new Set(w.queues.filter((q) => q.lead === me)
    .map((q) => q.id));
  const gm = s.role === "gm";
  const chain = w.tickets.filter((t) => made.has(t.id) && isOpen(t) &&
    t.assignee !== me && (acc !== "it" || t.kind === "staff") &&
    (t.escalatedTo === me || (leads.has(t.queueId) && t.autoLevel >= 2) ||
    (gm && t.autoLevel >= 3)));
  return { mine, escalated: chain,
    warn: mine.filter((t) => badge(t) === "warning"),
    late: mine.filter((t) => badge(t) === "breached"),
    unassigned: w.tickets.filter((t) => made.has(t.id) && isOpen(t) &&
      t.assignee === null && (acc !== "it" || t.kind === "staff")) };
}

const TICKET = (id: string): string => hrefOf("helpdesk", "tickets", id);

export function deskNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = meOf(d, s);
  const x = waitingFor(d, s, me);
  const day = d.payCalendar().asOf;
  return [...x.late.map((t) => sessionNote(me, `hd-late:${t.id}:${me}`,
    day, "A ticket is past its SLA", `Ticket ${t.ref}.`, TICKET(t.id), {
      title: "تذكرة تجاوزت مهلة الخدمة", text: `التذكرة ${t.ref}.` })),
  ...x.warn.map((t) => sessionNote(me, `hd-warn:${t.id}:${me}`, day,
    "A ticket is close to its SLA", `Ticket ${t.ref}.`, TICKET(t.id), {
      title: "تذكرة قريبة من مهلة الخدمة", text: `التذكرة ${t.ref}.` })),
  ...x.escalated.map((t) => sessionNote(me, `hd-esc:${t.id}:${me}`, day,
    "A ticket was escalated to you", `Ticket ${t.ref}.`, TICKET(t.id), {
      title: "تذكرة رُفعت إليك", text: `التذكرة ${t.ref}.` })),
  ];
}

export function deskTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = meOf(d, s);
  const x = waitingFor(d, s, me);
  const day = d.payCalendar().asOf;
  return [...x.mine.map((t) => sessionTask(me, `hd-task:${t.id}`,
    `Answer ticket ${t.ref}`, t.status === "new" ? "New" : "Open", day,
    TICKET(t.id), { title: `أجب على التذكرة ${t.ref}`,
      text: t.status === "new" ? "جديدة" : "مفتوحة" })),
  ...x.escalated.map((t) => sessionTask(me, `hd-esc-task:${t.id}`,
    `Look at escalated ticket ${t.ref}`, "Past its service limit", day,
    TICKET(t.id), { title: `راجع التذكرة المرفوعة ${t.ref}`,
      text: "تجاوزت حد الخدمة" }))];
}
