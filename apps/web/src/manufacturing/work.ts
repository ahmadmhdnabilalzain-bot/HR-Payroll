import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../kernel/define";
import { meOf } from "../payrun/flow/view";
import { mayView, seatOfState } from "./access";
import type { Order } from "./model";

/**
 * Orders past their due day and not done, and the To-do and bell rows
 * that follow. This module's own number, never a decision in the
 * approvals inbox. The seeded orders are due after the demo's day, so
 * the untouched demo has no row here. Rows name the order and its due
 * day, never a cost.
 */
export function lateOrders(s: DemoState, today: string): Order[] {
  if (!mayView(seatOfState(s))) return [];
  return s.mfg.orders.filter((o) => o.due < today &&
    (o.state === "released" || o.state === "inprogress"));
}

const LINK = (): string => hrefOf("mfg", "orders");

export function mfgTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = meOf(d, s);
  const today = d.payCalendar().asOf;
  return lateOrders(s, today).map((o) => sessionTask(me,
    `mfg-late-task:${o.id}:${me}`, `Production order late: ${o.number}`,
    `${o.number} was due ${o.due} and is not done.`, today, LINK(), {
      title: `أمر إنتاج متأخر: ${o.number}`,
      text: `كان موعد ${o.number} في ${o.due} ولم يكتمل.` }));
}

export function mfgNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = meOf(d, s);
  const today = d.payCalendar().asOf;
  return lateOrders(s, today).map((o) => sessionNote(me,
    `mfg-late-note:${o.id}:${me}`, today, "A production order is late",
    `${o.number} was due ${o.due}. Open Production orders.`, LINK(), {
      title: "أمر إنتاج متأخر",
      text: `${o.number} تجاوز موعده ${o.due}.` }));
}
