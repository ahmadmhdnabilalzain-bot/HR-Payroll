// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude.
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../kernel/define";
import { meOf } from "../payrun/flow/view";
import { crmAccess, mayWork, seatOfState } from "./access";
import { resolveTemplate } from "./templates";
import {
  activitiesDue, nudgeQueue, oppOf, quotesWaiting, renewalsDue, world,
} from "./world";

/**
 * What waits for a person in CRM, and the bell and To-do rows that
 * follow. One selector read by the navigation counts, the To-do and the
 * bell, so they agree. Only a manager or a rep gets rows (a finance seat
 * reads, it has nothing to do here). Titles and links hold no amount, no
 * phone number and no e-mail address.
 */
export interface Waiting {
  quotes: ReturnType<typeof quotesWaiting>;
  activities: ReturnType<typeof activitiesDue>;
  renewals: ReturnType<typeof renewalsDue>;
  nudges: ReturnType<typeof nudgeQueue>;
}

const NONE: Waiting = { quotes: [], activities: [], renewals: [],
  nudges: [] };

export function waitingFor(d: DemoData, s: DemoState, me: string):
  Waiting {
  const seat = seatOfState(s);
  if (!mayWork(crmAccess(seat))) return NONE;
  const w = world(s.crm);
  const tpl = resolveTemplate(s.crm);
  const today = d.payCalendar().asOf;
  // Only what was made in the demo (24dm: the sample company's Home
  // counts must not move): seeded rows are for the pages, not the bell.
  const own = (list: readonly { id: string }[]) => {
    const ids = new Set(list.map((x) => x.id));
    return (id: string): boolean => ids.has(id);
  };
  const q = own(s.crm.quotes), a = own(s.crm.activities);
  const r = own(s.crm.renewals);
  return {
    quotes: quotesWaiting(w, me, seat).filter((x) => q(x.id)),
    activities: activitiesDue(w, me, today).filter((x) => a(x.id)),
    renewals: renewalsDue(w, today).filter((x) => x.owner === me &&
      r(x.id)),
    nudges: nudgeQueue(w, tpl, today).filter((x) => x.quote.by === me &&
      q(x.quote.id)),
  };
}

const QUOTE = (id: string): string => hrefOf("crm", "quotes", id);
const PAGE = (...rest: string[]): string => hrefOf("crm", ...rest);

export function crmNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = meOf(d, s);
  const x = waitingFor(d, s, me);
  const w = world(s.crm);
  const out: NoteRow[] = [];
  for (const q of x.quotes) {
    out.push(sessionNote(me, `crm-sign-ask:${q.id}:${me}`, q.on,
      "A quotation waits for your sign-off", `Quotation ${q.ref}.`,
      QUOTE(q.id), { title: "عرض سعر بانتظار توقيعك",
        text: `عرض السعر ${q.ref}.` }));
  }
  for (const r of x.renewals) {
    const name = oppOf(w, r.oppId)?.name ?? "";
    out.push(sessionNote(me, `crm-renewal-ask:${r.id}:${me}`, r.remindOn,
      "A renewal is coming up", `${name}. Open Renewals.`, PAGE("renewals"),
      { title: "تجديد قريب", text: `${name}. افتح التجديدات.` }));
  }
  for (const n of x.nudges) {
    out.push(sessionNote(me, `crm-nudge-ask:${n.quote.id}:${me}:${n.n}`,
      n.nextOn ?? d.payCalendar().asOf,
      "A quotation has had no answer", `Quotation ${n.quote.ref}. ` +
      "Open Follow-ups.", PAGE("nudges"), {
        title: "عرض سعر دون رد", text: `عرض السعر ${n.quote.ref}. ` +
          "افتح المتابعات." }));
  }
  return out;
}

export function crmTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = meOf(d, s);
  const x = waitingFor(d, s, me);
  const w = world(s.crm);
  const today = d.payCalendar().asOf;
  return [
    ...x.quotes.map((q) => sessionTask(me, `crm-sign-task:${q.id}`,
      `Sign off quotation ${q.ref}`, "Waiting for your decision", q.on,
      QUOTE(q.id), { title: `وقّع على عرض السعر ${q.ref}`,
        text: "بانتظار قرارك" })),
    ...x.activities.map((a) => sessionTask(me, `crm-act-task:${a.id}`,
      a.subject, a.due === null || a.due >= today ? "Due today"
        : "Overdue", a.due ?? today, PAGE("activities"), {
        title: a.subject, text: a.due === null || a.due >= today
          ? "مستحق اليوم" : "متأخر" })),
    ...x.renewals.map((r) => sessionTask(me, `crm-renewal-task:${r.id}`,
      `Renewal reminder: ${oppOf(w, r.oppId)?.name ?? ""}`,
      "A renewal is coming up", r.remindOn, PAGE("renewals"), {
        title: `تذكير بالتجديد: ${oppOf(w, r.oppId)?.name ?? ""}`,
        text: "تجديد قريب" })),
    ...x.nudges.map((n) => sessionTask(me,
      `crm-nudge-task:${n.quote.id}:${n.n}`,
      `Follow up quotation ${n.quote.ref}`, "No answer yet",
      n.nextOn ?? today, PAGE("nudges"), {
        title: `تابع عرض السعر ${n.quote.ref}`, text: "لا رد حتى الآن" })),
  ];
}
