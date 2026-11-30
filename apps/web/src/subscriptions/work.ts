// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude and
// checked by the advisor method, not native reviewed.
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../kernel/define";
import { meOf } from "../payrun/flow/view";
import { mayView, seatOfState } from "./access";
import type { Contract } from "./model";
import { reminderOpen, remindDays } from "./world";

/**
 * Renewal reminders: a contract made in the demo whose term ends within
 * its template's reminder window (one month by default) and has not been
 * renewed or cancelled. One selector feeds the To-do and the bell, so the
 * two agree. The opening history is settled and gives no row, so the
 * untouched demo has none. Titles hold no amount.
 */
export function dueReminders(s: DemoState, asOf: string): Contract[] {
  if (!mayView(seatOfState(s))) return [];
  return s.subs.contracts.filter((c) => !c.opening &&
    reminderOpen(c, asOf, remindDays(c)));
}

const REN = (id: string): string => hrefOf("subscriptions", "renewals", id);

export function subsTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = meOf(d, s);
  return dueReminders(s, d.people.asOf).map((c) => sessionTask(me,
    `subs-renew-task:${c.id}`, `Renew ${c.ref}: ${c.party.name}`,
    "The term ends within the reminder window", c.on, REN(c.id), {
      title: `جدّد ${c.ref}: ${c.party.name}`,
      text: "تنتهي المدة خلال فترة التذكير" }));
}

export function subsNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = meOf(d, s);
  return dueReminders(s, d.people.asOf).map((c) => sessionNote(me,
    `subs-renew-ask:${c.id}:${me}`, d.people.asOf,
    "A subscription contract is due for renewal",
    `${c.party.name}, ${c.ref}. Open Renewals.`, REN(c.id), {
      title: "عقد اشتراك يحين موعد تجديده",
      text: `${c.party.name}، ${c.ref}. افتح التجديدات.` }));
}
