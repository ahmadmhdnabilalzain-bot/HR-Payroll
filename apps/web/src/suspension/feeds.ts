// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude.
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import { itemHref } from "../item/href";
import type { NoteRow, TaskRow } from "../kernel/define";
import { mayDecide, mayRun, reviewDue, waitsForGm } from "./model";
import { sFor } from "./text";

/**
 * What suspension adds to the To do list and the bell. Session records
 * only, so nothing exists until someone opens a suspension. Rows never
 * name the reason, a note or an amount. The General manager has a task
 * for each open case; HR has one when a review date has come (the
 * reminder); the person is told when their status changes.
 */
const en = sFor("en");
const ar = sFor("ar");

export function suspTasks(d: DemoData, s: DemoState): TaskRow[] {
  if (s.role !== "hr" && s.role !== "gm") return [];
  const me = personFor(d, s.role);
  const today = d.people.asOf;
  const out: TaskRow[] = [];
  for (const k of s.suspCases) {
    const href = itemHref("suspension", k.id);
    if (waitsForGm(k) && mayDecide(d, s, k.employeeId)) {
      out.push(sessionTask(me, `susp:${k.id}:sign`,
        en("taskSign", { ref: k.reference }), en("taskDetail"),
        k.openedOn, href, { title: ar("taskSign", { ref: k.reference }),
          text: ar("taskDetail") }));
    }
    if (reviewDue(k, today) && mayRun(d, s, k.employeeId)) {
      out.push(sessionTask(me, `susp:${k.id}:review`,
        en("taskReview", { ref: k.reference }), en("taskDetail"),
        k.review, href, { title: ar("taskReview", { ref: k.reference }),
          text: ar("taskDetail") }));
    }
  }
  return out;
}

export function suspNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = personFor(d, s.role);
  const out: NoteRow[] = [];
  for (const k of s.suspCases) {
    if (k.employeeId !== me) continue;
    const kind = k.status === "signed" ? "Signed"
      : k.status === "lifted" ? "Lifted"
        : k.status === "taken-back" ? "Taken" : null;
    if (kind === null) continue;
    const on = k.endedOn ?? k.signedOn ?? k.openedOn;
    out.push(sessionNote(me, `susp-me:${k.id}:${kind}`, on,
      en(`note${kind}`), en(`note${kind}Body`),
      `#/suspension/person/${k.employeeId}`,
      { title: ar(`note${kind}`), text: ar(`note${kind}Body`) }));
  }
  return out;
}

/** The count on the area: open cases for the General manager, reviews
 * that have come for HR. */
export const waitingCount = (d: DemoData, s: DemoState): number =>
  s.suspCases.filter((k) => (waitsForGm(k) && mayDecide(d, s,
    k.employeeId)) || (reviewDue(k, d.people.asOf) &&
    mayRun(d, s, k.employeeId))).length;

