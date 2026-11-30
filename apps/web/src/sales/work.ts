// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude and
// checked by the advisor method, not native reviewed.
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { meOf } from "../payrun/flow/view";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../kernel/define";
import { maySign, mayView, seatOfState } from "./access";
import type { Invoice } from "./model";
import { customerOf, world } from "./world";

/**
 * What waits for a person, and the bell and To-do rows that follow.
 * One selector read by the navigation count, the To-do and the bell, so
 * the three agree. Only what was made in the demo: the seeded rows are
 * settled, so the untouched demo has no rows here. None of it is a
 * decision in the approvals inbox. Titles hold no amount and no TRN.
 */
export function waitingFor(s: DemoState, me: string): Invoice[] {
  if (!maySign(seatOfState(s))) return [];
  return s.sales.invoices.filter((i) => i.state === "waiting" &&
    i.by !== me && i.submittedBy !== me &&
    s.sales.voids[i.id] === undefined);
}

const INV = (id: string): string => hrefOf("sales", "invoices", id);

export function salesTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = meOf(d, s);
  const w = world(s.sales);
  return waitingFor(s, me).map((i) => {
    const name = customerOf(w, i.customerId)?.name ?? "";
    return sessionTask(me, `sal-inv-task:${i.id}`,
      `Sign off a sales invoice: ${name}`,
      "Issuing gives it its number and books it", i.on, INV(i.id), {
        title: `وقّع على فاتورة مبيعات: ${name}`,
        text: "الإصدار يمنحها رقمها ويسجلها في الدفاتر" });
  });
}

export function salesNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = meOf(d, s);
  if (!mayView(seatOfState(s))) return [];
  const w = world(s.sales);
  const today = d.people.asOf;
  const name = (id: string): string => customerOf(w, id)?.name ?? "";
  const out: NoteRow[] = waitingFor(s, me).map((i) => sessionNote(me,
    `sal-inv-ask:${i.id}:${me}`, i.on,
    "A sales invoice waits for your sign-off",
    `${name(i.customerId)}. Open Sales invoices.`, INV(i.id), {
      title: "فاتورة مبيعات بانتظار توقيعك",
      text: `${name(i.customerId)}. افتح فواتير المبيعات.` }));
  for (const i of s.sales.invoices) {
    if (i.by !== me || s.sales.voids[i.id] !== undefined) continue;
    if (i.state === "issued") {
      out.push(sessionNote(me, `sal-inv-done:${i.id}:${me}`, today,
        "Your sales invoice was signed off and issued",
        `${name(i.customerId)}, ${i.number}.`, INV(i.id), {
          title: "تم التوقيع على فاتورة المبيعات وإصدارها",
          text: `${name(i.customerId)}، ${i.number}.` }, "info"));
    } else if (i.state === "draft" && i.returnReason !== "") {
      out.push(sessionNote(me, `sal-inv-back:${i.id}:${me}`, today,
        "Your sales invoice was sent back to draft",
        `${name(i.customerId)}. A reason was given.`, INV(i.id), {
          title: "أعيدت فاتورة المبيعات إلى المسودة",
          text: `${name(i.customerId)}. ذُكر سبب.` }, "info"));
    }
  }
  return out;
}
