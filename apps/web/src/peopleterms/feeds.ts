// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude.
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../kernel/define";
import { word } from "./strings";

/**
 * What terms add to To do and the bell, from this session's records
 * only: the General manager's sign-offs that wait, and HR's word on a
 * decided change. Rows name the person, never the terms or the reason.
 */
const nm = (d: DemoData, id: string, l: "en" | "ar"): string =>
  d.people.person(id)?.name[l] ?? id;

export function ptermsTasks(d: DemoData, s: DemoState): TaskRow[] {
  if (s.role !== "gm") return [];
  const me = personFor(d, s.role);
  return s.ptChanges.filter((c) => c.status === "proposed" &&
    c.proposedBy !== me).map((c) => sessionTask(me, `pterms:${c.id}`,
    word("en", "taskSign", { name: nm(d, c.employeeId, "en") }),
    word("en", "taskSignDetail"), c.proposedOn,
    `#/pterms/person/${c.employeeId}`,
    { title: word("ar", "taskSign", { name: nm(d, c.employeeId, "ar") }),
      text: word("ar", "taskSignDetail") }));
}

export function ptermsNotes(d: DemoData, s: DemoState): NoteRow[] {
  if (s.role !== "hr") return [];
  const me = personFor(d, s.role);
  return s.ptChanges.filter((c) => c.proposedBy === me &&
    (c.status === "signed" || c.status === "declined")).map((c) => {
    const key = c.status === "signed" ? "noteSigned" : "noteDeclined";
    return sessionNote(me, `pterms-note:${c.id}:${c.status}`,
      c.decidedOn ?? c.proposedOn,
      word("en", key, { name: nm(d, c.employeeId, "en") }),
      word("en", "noteBody"), `#/pterms/person/${c.employeeId}`,
      { title: word("ar", key, { name: nm(d, c.employeeId, "ar") }),
        text: word("ar", "noteBody") });
  });
}

/** The count on the area: changes waiting for the General manager. */
export const waitingCount = (_d: DemoData, s: DemoState): number =>
  s.role === "gm" ? s.ptChanges.filter((c) => c.status === "proposed")
    .length : 0;
