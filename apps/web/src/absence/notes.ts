// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude and
// checked by the advisor method, not native reviewed.
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import { itemHref } from "../item/href";
import type { NoteRow, TaskRow } from "../kernel/define";
import { itemIdOf, unexplainedToday } from "./detect";
import { KIND_WORD, proofStateOf } from "./rules";

const nameOf = (d: DemoData, id: string): string =>
  d.people.person(id)?.name.en ?? id;
const nameAr = (d: DemoData, id: string): string =>
  d.people.person(id)?.name.ar ?? nameOf(d, id);

/** Bell rows: HR hears of an unexplained absence; the person hears
 * that HR recorded an absence and waits for the proof. */
export function absenceNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = personFor(d, s.role);
  const out: NoteRow[] = [];
  if (s.role === "hr") {
    for (const u of unexplainedToday(d, s)) {
      out.push(sessionNote(me, `absent-open:${itemIdOf(u)}`,
        u.date, `${nameOf(d, u.employeeId)} has not turned up`,
        "No attendance logged, no leave and no message. Contact them, then " +
        "record what happened.", itemHref("absence", itemIdOf(u)),
        { title: `${nameAr(d, u.employeeId)} لم يحضر`,
          text: "لا بصمة ولا إجازة ولا إبلاغ. تواصل معه ثم سجّل ما حدث." }));
    }
  }
  for (const r of s.absences) {
    if (r.voided || r.employeeId !== me || r.proof !== null ||
      !r.proofNeeded) continue;
    out.push(sessionNote(me, `absence-proof:${r.id}:${me}`, r.recordedOn,
      "Your absence was recorded: add your proof",
      `${KIND_WORD[r.kind]}, ${r.startDate}. Upload the paper when you ` +
      "have it.", hrefOf("absence", "person", me),
      { title: "سُجّل غيابك: أضف المستند",
        text: "ارفع المستند عند توفره." }));
  }
  return out;
}

/** To-do rows for HR: decide each unexplained absence, and chase
 * proof still awaited. Counted nowhere as an approval. */
export function absenceTasks(d: DemoData, s: DemoState): TaskRow[] {
  if (s.role !== "hr") return [];
  const me = personFor(d, s.role);
  const out: TaskRow[] = [];
  for (const u of unexplainedToday(d, s)) {
    out.push(sessionTask(me, `absent-open:${itemIdOf(u)}`,
      `Decide: ${nameOf(d, u.employeeId)} did not turn up`,
      "Unexplained absence today. Open it to contact the person and " +
      "record what happened.", u.date, itemHref("absence", itemIdOf(u)),
      { title: `قرار: ${nameAr(d, u.employeeId)} لم يحضر`,
        text: "غياب غير مبرَّر اليوم. افتحه للتواصل وتسجيل ما حدث." }));
  }
  for (const r of s.absences) {
    if (r.voided || proofStateOf(r) !== "awaited") continue;
    out.push(sessionTask(me, `absence-proof:${r.id}`,
      `Proof awaited: ${nameOf(d, r.employeeId)}`,
      `${KIND_WORD[r.kind]} from ${r.startDate}. Ask for the paper or ` +
      "add it for them.", r.recordedOn,
      hrefOf("absence", "person", r.employeeId),
      { title: `المستند مطلوب: ${nameAr(d, r.employeeId)}`,
        text: "اطلب المستند أو أضفه نيابةً عنه." }));
  }
  return out;
}
