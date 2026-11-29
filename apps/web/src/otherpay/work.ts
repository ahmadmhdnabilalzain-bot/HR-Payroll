// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude and
// checked by the advisor method, not native reviewed.
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../kernel/define";
import { meOf } from "../payrun/flow/view";
import { mayView, seatOf } from "./access";
import { stateOf, waitingSeat, type OtherPayment } from "./model";
import { bonusRunRows } from "./runs";

/**
 * What waits for a person, and the To-do and bell rows that follow. One
 * selector read by the navigation count, the To-do and the bell, so the
 * three agree. Nothing exists until someone makes an Other payment, so
 * the untouched demo has no rows here. Titles and links hold no amount
 * and no name.
 */
export function waitingFor(s: DemoState, me: string): OtherPayment[] {
  if (!mayView(s)) return [];
  const seat = seatOf(s);
  return s.otherPay.items.filter((p) => {
    const st = stateOf(p);
    if (st === "waiting") {
      const n = p.signs.findIndex((x) => x === null);
      return waitingSeat(p) === seat &&
        !p.signs.slice(0, n).some((x) => x?.by === me);
    }
    return seat === "hr" && (st === "draft" || st === "signed-off");
  });
}

const PAGE = (id: string): string => hrefOf("otherpay", id);
const TYPE: Record<OtherPayment["type"], string> = { bonus: "bonus",
  commission: "commission", reimbursement: "reimbursement",
  rectification: "rectification" };
const TYPE_AR: Record<OtherPayment["type"], string> = { bonus: "مكافأة",
  commission: "عمولة", reimbursement: "تعويض", rectification: "تصحيح" };

export function otherTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = meOf(d, s);
  const on = d.payCalendar().asOf;
  // A signed-off bonus run waits for its payment record, here.
  const runs = !mayView(s) || seatOf(s) !== "hr" ? []
    : bonusRunRows(s).filter((r) => r.paid === null).map((r) =>
      sessionTask(me, `op-task:${r.id}:signed`,
        `Record the payment of: bonus run (${r.id}, not a payroll)`,
        "An Other payment. It is not part of the payroll.", on,
        hrefOf("otherpay"), { title: `سجّل دفع: دورة مكافآت (${r.id})`,
          text: "دفعة أخرى. ليست جزءاً من كشف الرواتب." }));
  return [...runs, ...waitingFor(s, me).map((p) => {
    const st = stateOf(p);
    const what = st === "draft" ? "Send for sign-off"
      : st === "signed-off" ? "Record the payment of"
        : p.signs.findIndex((x) => x === null) === 1 &&
          p.chain === "hr-finance-gm" ? "Check" : "Sign off";
    const ar = st === "draft" ? "أرسل للتوقيع" : st === "signed-off"
      ? "سجّل دفع" : "راجع أو وقّع";
    return sessionTask(me, `op-task:${p.id}:${st}`,
      `${what}: ${TYPE[p.type]} (${p.id}, not a payroll)`,
      "An Other payment. It is not part of the payroll.", on,
      PAGE(p.id), { title: `${ar}: ${TYPE_AR[p.type]} (${p.id})`,
        text: "دفعة أخرى. ليست جزءاً من كشف الرواتب." });
  })];
}

export function otherNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = meOf(d, s);
  if (!mayView(s)) return [];
  const on = d.payCalendar().asOf;
  const out: NoteRow[] = [];
  for (const p of s.otherPay.items) {
    if (p.by !== me || seatOf(s) !== "hr") continue;
    const st = stateOf(p);
    const mk = (key: string, title: string, body: string, ar: string):
      void => {
      out.push(sessionNote(me, `op-note:${p.id}:${key}`,
        (p.paid?.on ?? p.declined?.on ?? on).slice(0, 10), title, body,
        PAGE(p.id), { title: ar, text: body }, "info"));
    };
    if (st === "declined") {
      mk("declined", `${p.id} was declined`, p.declined?.reason ?? "",
        `تم رفض الدفعة ${p.id}`);
    } else if (st === "signed-off") {
      mk("signed", `${p.id} was signed off`, "Record the payment when it " +
        "is made. It is not a payroll.", `تم توقيع الدفعة ${p.id}`);
    } else if (st === "paid") {
      mk("paid", `${p.id} was recorded as paid`, "Not a payroll.",
        `سُجّلت الدفعة ${p.id} كمدفوعة`);
    }
  }
  return out;
}
