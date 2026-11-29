// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude and
// checked by the advisor method, not native reviewed.
import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { sessionNote, sessionTask } from "../../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../../kernel/define";
import { salaryFile } from "../../tenant/say";
import { closeWhy } from "./close";
import { rejectedLines, lifeOf } from "./model";
import { runView } from "./view";

/**
 * What the chain and the file's life put on Home (To-do and the bell).
 * Every row waits on someone acting in the demo: the untouched story
 * has the Finance step done and the run at the General Manager, so it
 * has no row here, and HR's "Waiting for a decision" is not touched
 * (none of these is an approvals inbox item). Titles and links hold no
 * amount, account or reference.
 */
const CHECK = "#/pay-run/check";
const APPROVE = "#/pay-run/approve";
const PAY = "#/pay-run/pay";
const OTHER = "#/otherpay";

export function runFlowTasks(d: DemoData, s: DemoState): TaskRow[] {
  const v = runView(d, s);
  const f = v.flow;
  const me = v.me;
  const on = d.payCalendar().asOf;
  const file = salaryFile();
  const out: TaskRow[] = [];
  if (v.seat === "finance" && v.financeWaiting && !v.signedOff &&
    f.file === null && me !== v.maker && f.check === null) {
    out.push(sessionTask(me, "rf-task-check", "Check the pay run",
      "HR prepared it. You check it, then the General Manager signs off.",
      on, CHECK, { title: "راجع كشف الرواتب",
        text: "أعدّه قسم الموارد البشرية. تراجعه ثم يوقّع المدير العام." }));
  }
  if (v.seat === "hr" && f.check?.verdict === "sent-back" &&
    f.file === null) {
    out.push(sessionTask(me, "rf-task-resend",
      "Fix the pay run Finance sent back", f.check.reason, on, APPROVE,
      { title: "صحّح كشف الرواتب الذي أعادته المالية",
        text: f.check.reason }));
  }
  const life = lifeOf(f);
  if (v.seat === "hr" && v.signedOff && life === "not-issued") {
    out.push(sessionTask(me, "rf-task-issue", `Issue the ${file}`,
      "The General Manager signed the run off. Issue the file once.",
      on, PAY, { title: "أصدر ملف الرواتب",
        text: "وقّع المدير العام. أصدر الملف مرة واحدة." }));
  }
  if (v.seat === "hr" && life === "issued") {
    out.push(sessionTask(me, "rf-task-submit",
      `Record where the ${file} went`, "Where it was sent, and the " +
      "reference you were given.", on, PAY, { title: "سجّل وجهة ملف الرواتب",
        text: "أين أُرسل والمرجع الذي أُعطيته." }));
  }
  if (v.seat === "hr" && life === "submitted") {
    out.push(sessionTask(me, "rf-task-result",
      `Record the result of the ${file}`, "Paid, or returned, person by " +
      "person.", on, PAY, { title: "سجّل نتيجة ملف الرواتب",
        text: "مدفوع أو مُعاد، لكل شخص." }));
  }
  if (v.seat === "hr" && life === "rejected" &&
    rejectedLines(f).length > 0) {
    out.push(sessionTask(me, "rf-task-rectify",
      "Some lines were returned: pay them as a rectification",
      "A rectification is an Other payment linked to this run.", on,
      OTHER, { title: "عادت بعض الأسطر: ادفعها كتصحيح",
        text: "التصحيح دفعة أخرى مرتبطة بهذا الكشف." }));
  }
  return out;
}

export function runFlowNotes(d: DemoData, s: DemoState): NoteRow[] {
  const v = runView(d, s);
  const f = v.flow;
  const me = v.me;
  const on = d.payCalendar().asOf;
  const out: NoteRow[] = [];
  if (v.seat === "gm" && !v.signedOff && f.check !== undefined &&
    f.check !== null && f.check.verdict === "checked") {
    out.push(sessionNote(me, `rf-note-checked:${me}`, f.check.on.slice(0, 10),
      "Finance checked the pay run", "It waits for your sign-off.",
      APPROVE, { title: "راجعت المالية كشف الرواتب",
        text: "بانتظار توقيعك." }));
  }
  if (v.seat === "hr" && f.check?.verdict === "sent-back") {
    out.push(sessionNote(me, `rf-note-back:${me}`, f.check.on.slice(0, 10),
      "Finance sent the pay run back", f.check.reason, APPROVE,
      { title: "أعادت المالية كشف الرواتب", text: f.check.reason }));
  }
  const closing = (v.seat === "finance" || v.seat === "gm") &&
    f.result !== null && closeWhy(s, me) === null;
  if (closing) {
    out.push(sessionNote(me, `rf-note-close:${me}`, on,
      "The pay run is ready to close",
      "Paid, reconciled, nothing returned is left open.", CHECK,
      { title: "كشف الرواتب جاهز للإغلاق",
        text: "مدفوع ومطابق ولا شيء مُعاد مفتوح." }));
  }
  return out;
}
