import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../kernel/define";
import { createT } from "../i18n/t";
import { dirNow } from "./model";

/**
 * HR's flags from directory sync: a directory account that is off while
 * HR has the person active. It is only flagged, never changed. Shown in
 * the bell and To do, in both languages, while the switch is on.
 */
const en = createT("en");
const ar = createT("ar");

function flagged(d: DemoData, s: DemoState) {
  const on = s.featureOn["directory-sync"];
  if (s.role !== "hr" || !on) return [];
  return dirNow(d, s.dirLog, on).plan.flags.filter((f) =>
    f.kind === "disabled-but-active");
}

export function dirNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = personFor(d, "hr");
  const href = hrefOf("directory-sync", "run");
  return flagged(d, s).map((f) => sessionNote(me,
    `dir-flag:${f.employeeNumber}`, d.people.asOf,
    en("directorySync.flag.title", { name: f.name }),
    en("directorySync.flag.body"), href,
    { title: ar("directorySync.flag.title", { name: f.name }),
      text: ar("directorySync.flag.body") }));
}

export function dirTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = personFor(d, "hr");
  const href = hrefOf("directory-sync", "run");
  return flagged(d, s).map((f) => sessionTask(me,
    `dir-flag:${f.employeeNumber}`,
    en("directorySync.task.title", { name: f.name }),
    en("directorySync.task.body"), d.people.asOf, href,
    { title: ar("directorySync.task.title", { name: f.name }),
      text: ar("directorySync.task.body") }));
}
