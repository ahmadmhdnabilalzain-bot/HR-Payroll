// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude.
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import { itemHref } from "../item/href";
import type { NoteRow, TaskRow } from "../kernel/define";
import { isHrSeat, siteOfSeat } from "./model";
import { makeTx } from "./strings";

/**
 * What temp staffing adds to the To do list and the bell: session
 * records only. HR and the General manager get a row for each sheet
 * that waits for a sign-off; a manager hears of a declined sheet of
 * their own site. Rows hold a reference, never a name, hours or pay.
 * With nothing entered there are no rows, so Home does not change.
 */
const en = makeTx("en");
const ar = makeTx("ar");

export function tempTasks(d: DemoData, s: DemoState): TaskRow[] {
  if (!isHrSeat(s) || s.readOnly) return [];
  const me = personFor(d, s.role);
  return s.tmpSheets.filter((x) => x.status === "submitted").map((x) =>
    sessionTask(me, `temp:${x.id}:${x.events.length}`,
      en("taskTitle", { ref: x.ref }), en("taskDetail"),
      x.events[x.events.length - 1]?.on ?? x.weekStart,
      itemHref("tempsheet", x.id), { title: ar("taskTitle",
        { ref: x.ref }), text: ar("taskDetail") }));
}

export function tempNotes(d: DemoData, s: DemoState): NoteRow[] {
  if (s.role !== "manager") return [];
  const me = personFor(d, s.role);
  const site = siteOfSeat(d, s);
  return s.tmpSheets.filter((x) => x.status === "declined" &&
    x.siteId === site).map((x) => sessionNote(me,
    `temp-declined:${x.id}:${x.events.length}`,
    x.events[x.events.length - 1]?.on ?? x.weekStart,
    en("noteDeclined", { ref: x.ref }), en("noteDeclinedBody"),
    "#/tempstaff/sheets", { title: ar("noteDeclined", { ref: x.ref }),
      text: ar("noteDeclinedBody") }));
}
