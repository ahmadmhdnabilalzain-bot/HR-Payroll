// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude and
// checked by the advisor method, not native reviewed.
import type { DemoData } from "../../demo/data/types";
import { hrefOf } from "../../demo/route";
import type { DemoState } from "../../demo/state";
import type { NewHire, TimeFix } from "../../demo/more-state";
import { personFor } from "../../demo/time-off";
import { sessionNote, sessionTask, shortDate }
  from "../../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../../kernel/define";

/**
 * New employees and time card corrections made in the demo: who they
 * wait for, and the bell and To-do rows that follow. One selector each,
 * read by the navigation badge, the To-do and the bell, so the three
 * agree. Nothing here exists until someone sends one.
 */
const HIRES = hrefOf("people", "more", "new");
const CARD = hrefOf("me", "timecard");

const nameOf = (d: DemoData, id: string): string =>
  d.people.person(id)?.name.en ?? id;

/** New employee records waiting for this person's sign-off. */
export const hiresFor = (s: DemoState, me: string): NewHire[] =>
  s.newHires.filter((h) => !h.withdrawn && h.checkerId === me &&
    s.decided[h.approvalId] === undefined);

/** Corrections waiting for this person's decision (never their own). */
export const fixesFor = (s: DemoState, me: string): TimeFix[] =>
  s.timeFixes.filter((f) => !f.withdrawn && f.checkerId === me &&
    f.employeeId !== me && s.decided[f.approvalId] === undefined);

/** Corrections the checker agreed, for one person: the register's line. */
export const agreedFixes = (s: DemoState, employeeId: string): TimeFix[] =>
  s.timeFixes.filter((f) => !f.withdrawn && f.employeeId === employeeId &&
    s.decided[f.approvalId] === "approve");

export function moreTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = personFor(d, s.role);
  return [...hiresFor(s, me).map((h) => sessionTask(me,
    `hire-task:${h.id}`, `Sign off new employee: ${h.name}`,
    `Starts ${shortDate(h.startOn)}`, h.requestedOn, HIRES,
    { title: `وقّع على موظف جديد: ${h.name}`,
      text: `يبدأ في ${shortDate(h.startOn)}` })),
  ...fixesFor(s, me).map((f) => sessionTask(me, `fix-task:${f.id}`,
    `Decide a time card correction: ${nameOf(d, f.employeeId)}, ` +
    shortDate(f.date), f.reason, f.requestedOn, CARD,
    { title: `قرار بشأن تصحيح بطاقة الدوام: ${nameOf(d, f.employeeId)}`,
      text: f.reason }))];
}

const word = (v: "approve" | "decline", yes: string, no: string): string =>
  v === "approve" ? yes : no;

export function moreNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = personFor(d, s.role);
  const out: NoteRow[] = [];
  const today = d.people.asOf;
  for (const h of s.newHires) {
    if (h.withdrawn) continue;
    const v = s.decided[h.approvalId];
    if (h.checkerId === me && v === undefined) {
      out.push(sessionNote(me, `hire-ask:${h.id}:${me}`, h.requestedOn,
        "A new employee waits for your sign-off", `${h.name} starts ` +
        `${shortDate(h.startOn)}. Open New employee to sign off.`, HIRES,
        { title: "موظف جديد بانتظار توقيعك",
          text: `${h.name} يبدأ في ${shortDate(h.startOn)}.` }));
    }
    if (h.makerId === me && v !== undefined) {
      out.push(sessionNote(me, `hire-done:${h.id}:${me}:${v}`, today,
        word(v, "Your new employee record was signed off",
          "Your new employee record was declined"),
        `${h.name}, by ${nameOf(d, h.checkerId)}.`, HIRES,
        { title: word(v, "تم التوقيع على سجل الموظف الجديد",
          "تم رفض سجل الموظف الجديد"),
        text: `${h.name}، من ${nameOf(d, h.checkerId)}.` }, "info"));
    }
  }
  for (const f of s.timeFixes) {
    if (f.withdrawn) continue;
    const v = s.decided[f.approvalId];
    if (f.checkerId === me && f.employeeId !== me && v === undefined) {
      out.push(sessionNote(me, `fix-ask:${f.id}:${me}`, f.requestedOn,
        `${nameOf(d, f.employeeId)} asked for a time card correction`,
        `${shortDate(f.date)}: ${f.reason}`, CARD,
        { title: `${nameOf(d, f.employeeId)} طلب تصحيح بطاقة الدوام`,
          text: `${shortDate(f.date)}: ${f.reason}` }));
    }
    if (f.employeeId === me && v !== undefined) {
      out.push(sessionNote(me, `fix-done:${f.id}:${me}:${v}`, today,
        word(v, "Your time card correction was agreed",
          "Your time card correction was declined"),
        `${shortDate(f.date)}, by ${nameOf(d, f.checkerId)}.`, CARD,
        { title: word(v, "تمت الموافقة على تصحيح بطاقة الدوام",
          "تم رفض تصحيح بطاقة الدوام"),
        text: `${shortDate(f.date)}، من ${nameOf(d, f.checkerId)}.` },
        "info"));
    }
  }
  return out;
}
