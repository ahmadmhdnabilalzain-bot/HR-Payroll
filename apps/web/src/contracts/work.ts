// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude.
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../kernel/define";
import { meOf } from "../payrun/flow/view";
import { mayRead, mayView, mayWork, seatOfState } from "./access";
import type { Contract } from "./model";
import { nextStep, remindersDue, type Reminder } from "./world";

/**
 * What waits for a person in Contracts, and the bell and To-do rows that
 * follow. One selector read by the navigation count, the To-do and the
 * bell, so the three agree. Two things only: a contract of mine that has
 * a reminder due (the end, or the notice date), and a sign-off step that
 * is mine to take.
 *
 * Only contracts made in the demo give rows (ids not starting "con-s"):
 * the seeded register is for its pages, not for the bell, so the sample
 * company's Home counts and "Waiting for a decision" never move. It is
 * this module's own number, never a decision in the approvals inbox.
 * Titles and links hold the reference and the title, never a value.
 */
export interface Waiting {
  reminders: Reminder[];
  signoffs: Contract[];
}

const NONE: Waiting = { reminders: [], signoffs: [] };
const mine = (c: Contract): boolean => !c.id.startsWith("con-s");

export function waitingFor(d: DemoData, s: DemoState, me: string):
  Waiting {
  const seat = seatOfState(s);
  if (!mayView(seat)) return NONE;
  const today = d.payCalendar().asOf;
  const own = s.contracts.contracts.filter((c) => mine(c) &&
    mayRead(seat, me, c));
  return {
    reminders: own.filter((c) => c.ownerId === me).flatMap((c) =>
      remindersDue(c, today, s.contracts.settings)),
    signoffs: !mayWork(seatOfState(s)) ? [] : own.filter((c) => {
      const i = nextStep(c);
      return i >= 0 && c.steps[i]!.personId === me;
    }),
  };
}

const PAGE = (id: string, tab = ""): string => tab === ""
  ? hrefOf("contracts", "contract", id)
  : hrefOf("contracts", "contract", id, tab);

const why = (r: Reminder): string => r.kind === "expiry" ? "ends" : "notice";

export function contractsTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = meOf(d, s);
  const w = waitingFor(d, s, me);
  const today = d.payCalendar().asOf;
  return [...w.signoffs.map((c) => sessionTask(me,
    `con-sign-task:${c.id}:${me}`, `Sign off ${c.ref}: ${c.titleEn}`,
    "Your step in the internal sign-off record is waiting.", today,
    PAGE(c.id, "steps"), { title: `وقّع على ${c.ref}`,
      text: "خطوتك في سجل التوقيع الداخلي بانتظارك." })),
  ...w.reminders.map((r) => sessionTask(me,
    `con-remind-task:${r.contract.id}:${r.kind}:${me}`,
    `${r.contract.ref}: ${r.kind === "expiry" ? "ends" : "notice date"} ` +
    `${r.due}`, `Decide whether to renew, end or give notice (${why(r)}).`,
    r.due, PAGE(r.contract.id), { title: `${r.contract.ref}: ` +
      `${r.kind === "expiry" ? "ينتهي" : "تاريخ الإشعار"} ${r.due}`,
    text: "قرّر هل تجدد العقد أو تنهيه أو ترسل إشعاراً." }))];
}

export function contractsNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = meOf(d, s);
  const w = waitingFor(d, s, me);
  const today = d.payCalendar().asOf;
  return [...w.signoffs.map((c) => sessionNote(me,
    `con-sign-note:${c.id}:${me}`, today, "Contract waiting for you",
    `${c.ref}: ${c.titleEn}. Open the sign-off steps.`,
    PAGE(c.id, "steps"), { title: "عقد بانتظارك",
      text: `${c.ref}: خطوة التوقيع الداخلي بانتظارك.` })),
  ...w.reminders.map((r) => sessionNote(me,
    `con-remind-note:${r.contract.id}:${r.kind}:${me}`, today,
    r.kind === "expiry" ? "A contract is ending" : "A notice date is near",
    `${r.contract.ref}: ${r.contract.titleEn}, ${r.due}.`,
    PAGE(r.contract.id), { title: r.kind === "expiry" ? "عقد ينتهي قريباً"
      : "تاريخ إشعار قريب", text: `${r.contract.ref}: ${r.due}.` }))];
}
