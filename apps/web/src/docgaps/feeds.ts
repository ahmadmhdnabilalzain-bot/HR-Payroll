import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../kernel/define";
import { readGaps } from "./gaps";
import type { Reminder } from "./rules";
import { kindWord, sayFor } from "./words";

/**
 * What a reminder adds to the person's inbox and To do list: one note
 * and one task for each reminder, only while the document is still
 * missing and not waived. Nothing exists until HR sends one, so the
 * seeded Home does not change. Rows name the kind, never a number.
 */
const en = sayFor("en");
const ar = sayFor("ar");
const HREF = "#/docgaps/mine";

/** The reminders sent to this person for documents still missing. */
function open(d: DemoData, s: DemoState): Reminder[] {
  const me = personFor(d, s.role);
  const mine = s.dgReminders.filter((r) => r.employeeId === me);
  if (mine.length === 0) return [];
  const still = new Set(readGaps(d, s).ev.gaps.filter((g) =>
    g.employeeId === me).map((g) => g.kind));
  return mine.filter((r) => still.has(r.kind));
}

export function docGapsNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = personFor(d, s.role);
  return open(d, s).map((r) => sessionNote(me, `dg-note:${r.id}`, r.on,
    en("noteTitle"), en("noteBody", { kind: kindWord(en, r.kind) }),
    HREF, { title: ar("noteTitle"),
      text: ar("noteBody", { kind: kindWord(ar, r.kind) }) }));
}

export function docGapsTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = personFor(d, s.role);
  return open(d, s).map((r) => sessionTask(me, `dg-task:${r.id}`,
    en("taskTitle", { kind: kindWord(en, r.kind) }), en("taskDetail"),
    r.on, HREF, { title: ar("taskTitle", { kind: kindWord(ar, r.kind) }),
      text: ar("taskDetail") }));
}

/** HR's count on the area: documents missing now (0 with no rules). */
export function docGapsWaiting(d: DemoData, s: DemoState): number {
  if (s.role !== "hr" || s.dgRules.length === 0) return 0;
  return readGaps(d, s).ev.gaps.length;
}
