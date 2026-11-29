import { runApprovalId } from "../demo/derive";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { meOf } from "../payrun/flow/view";
import type { NoteRow, TaskRow } from "../kernel/define";
import { payrollBank, salaryFile } from "../tenant/say";
import { waitingMapAsks } from "./mapLog";
import { waitingAsks } from "./periods";
import { waitingJournals, type LedgerEvent } from "./state";

/**
 * What the ledger puts on Home: To-do rows for the person who must act
 * and bell notes for the person who asked. None of it holds an amount,
 * and none of it is a decision in the approvals inbox, so HR's
 * "Waiting for a decision" never moves. Every row appears only after
 * someone acts in the demo (or the pay run is signed off), so the
 * untouched story is unchanged.
 */
const JOURNALS = "#/ledger/journals";
const PERIODS = "#/ledger/periods";
const MAP = "#/ledger/expense-map";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"];
const day = (iso: string) => ({ iso, display: `${Number(iso.slice(8, 10))
} ${MONTHS[Number(iso.slice(5, 7)) - 1] ?? ""}` });

const task = (me: string, id: string, title: string, detail: string,
  href: string, ar: { title: string; text: string }): TaskRow =>
  ({ id: `ledger:${id}`, assigneeId: me, title, detail, dueOn: null,
    dueText: "", urgency: "soon", priority: "normal", status: "open",
    completedOn: null, source: { kind: "checklist", id: `ledger:${id}` },
    subjectEmployeeId: null, target: href, href, ar });

const note = (me: string, id: string, on: string, today: string,
  level: NoteRow["level"], title: string, body: string, href: string,
  ar: { title: string; text: string }): NoteRow =>
  ({ id: `note-ledger-${id}`, assigneeId: me, createdOn: day(on),
    agoText: on === today ? "Today" : day(on).display, level, title,
    body, read: false, source: { kind: "ledger", id }, target: href,
    href, ar });

const phaseSigned = (d: DemoData, s: DemoState): boolean => {
  const run = runApprovalId(d);
  return run !== null && s.decided[run] === "approve";
};

const prepared = (log: readonly LedgerEvent[], seq: number) =>
  log.find((e) => e.kind === "j-prepare" && e.seq === seq);

/** To do: the second person's sign-offs, and HR's file to mark. */
export function ledgerTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = meOf(d, s);
  const out: TaskRow[] = [];
  for (const j of waitingJournals(s.ledgerLog)) {
    if (j.by === me || s.role !== "gm") continue;
    out.push(task(me, `j:${j.seq}`, "Sign off: manual journal",
      `${d.employee(j.by).name.en} prepared it and gave a reason.`,
      `${JOURNALS}/man:${j.seq}`, { title: "وقّع: قيد يدوي",
        text: `${d.employee(j.by).name.en} أعدّه وذكر السبب.` }));
  }
  for (const a of waitingAsks(s.ledgerLog)) {
    if (a.by === me || s.role !== "gm") continue;
    out.push(task(me, `p:${a.seq}`, `Sign off: move ${a.period} to ${
      a.to}`, `${d.employee(a.by).name.en} asked, with a reason.`,
    PERIODS, { title: `وقّع: نقل ${a.period} إلى ${a.to}`,
      text: `${d.employee(a.by).name.en} طلب ذلك مع السبب.` }));
  }
  for (const a of waitingMapAsks(s.ledgerLog)) {
    if (a.by === me || s.role !== "gm") continue;
    out.push(task(me, `em:${a.seq}`, "Sign off: expense account change",
      `${d.employee(a.by).name.en} asked, with a reason.`, MAP,
      { title: "وقّع: تغيير حساب مصروفات",
        text: `${d.employee(a.by).name.en} طلب ذلك مع السبب.` }));
  }
  const paid = s.ledgerLog.some((e) => e.kind === "paid");
  if (s.role === "hr" && phaseSigned(d, s) && !paid &&
    s.runFlow.result !== null) {
    out.push(task(me, "paid", `Mark the ${salaryFile()} as paid`,
      `Once it is uploaded to ${payrollBank()}. The clearing entry posts.`,
      "#/pay-run/pay", { title: "حدّد الملف كمدفوع",
        text: "بعد رفعه إلى البنك يُرحَّل قيد التسوية." }));
  }
  return out;
}

/** The bell: what was decided about what you asked, and what is new. */
export function ledgerNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = meOf(d, s);
  const out: NoteRow[] = [];
  const today = d.payCalendar().asOf;
  const log = s.ledgerLog;
  for (const j of waitingJournals(log)) {
    if (s.role !== "gm" || j.by === me) continue;
    out.push(note(me, `jw-${j.seq}`, j.on, today, "action",
      "A manual journal waits for you",
      `${d.employee(j.by).name.en} prepared it with a reason.`,
      `${JOURNALS}/man:${j.seq}`, { title: "قيد يدوي بانتظارك",
        text: `${d.employee(j.by).name.en} أعدّه مع السبب.` }));
  }
  for (const a of waitingAsks(log)) {
    if (s.role !== "gm" || a.by === me) continue;
    out.push(note(me, `pw-${a.seq}`, a.on, today, "action",
      "A period move waits for you", `Move ${a.period} to ${a.to}.`,
      PERIODS, { title: "نقل فترة بانتظارك",
        text: `نقل ${a.period} إلى ${a.to}.` }));
  }
  for (const a of waitingMapAsks(log)) {
    if (s.role !== "gm" || a.by === me) continue;
    out.push(note(me, `emw-${a.seq}`, a.on, today, "action",
      "An expense account change waits for you",
      `${d.employee(a.by).name.en} asked, with a reason.`, MAP,
      { title: "تغيير حساب مصروفات بانتظارك",
        text: `${d.employee(a.by).name.en} طلب ذلك مع السبب.` }));
  }
  for (const e of log) {
    if (e.kind === "map-decide") {
      const a = log.find((x) => x.kind === "map-ask" && x.seq === e.of);
      if (a === undefined || a.by !== me) continue;
      const signed = e.verdict === "sign";
      out.push(note(me, `emd-${e.seq}`, e.on, today, "info", signed
        ? "Your expense account change was signed off"
        : "Your expense account change was declined", signed
        ? "It applies to claims signed off from now." : e.note, MAP,
      { title: signed ? "تم توقيع تغيير الحساب" : "تم رفض تغيير الحساب",
        text: signed ? "يسري على المطالبات الموقَّعة من الآن." : e.note }));
    }
    if (e.kind === "j-decide") {
      const p = prepared(log, e.of);
      if (p === undefined || p.by !== me) continue;
      const signed = e.verdict === "sign";
      out.push(note(me, `jd-${e.seq}`, e.on, today, signed ? "info"
        : "action", signed ? "Your journal was signed off"
        : "Your journal was declined", signed
        ? "It is posted." : e.note, `${JOURNALS}/man:${p.seq}`,
      { title: signed ? "تم توقيع قيدك" : "تم رفض قيدك",
        text: signed ? "تم ترحيله." : e.note }));
    }
    if (e.kind === "period-decide") {
      const a = log.find((x) => x.kind === "period-ask" && x.seq === e.of);
      if (a === undefined || a.by !== me) continue;
      const signed = e.verdict === "sign";
      out.push(note(me, `pd-${e.seq}`, e.on, today, "info", signed
        ? "Your period move was signed off"
        : "Your period move was declined", signed ? "The month moved."
        : e.note, PERIODS, { title: signed ? "تم توقيع نقل الفترة"
          : "تم رفض نقل الفترة", text: signed ? "تم نقل الشهر." : e.note }));
    }
    if (e.kind === "paid" && s.role === "gm") {
      out.push(note(me, `paid-${e.seq}`, e.on, today, "info",
        `The ${salaryFile()} was marked as paid`,
        "The clearing journal is posted.", `${JOURNALS}/auto:file:${
          e.run}`, { title: "تم تحديد الملف كمدفوع",
          text: "تم ترحيل قيد التسوية." }));
    }
  }
  return out;
}
