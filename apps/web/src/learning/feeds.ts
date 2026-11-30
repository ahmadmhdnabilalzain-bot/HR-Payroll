import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { createT } from "../i18n/t";
import { sessionNote } from "../home/inbox/session-rows";
import { itemHref } from "../item/href";
import type { NoteRow } from "../kernel/define";
import { canDecide } from "./access";
import { keyOf } from "./model";
import { learnView, viewerOf } from "./store";

/**
 * What Learning adds to the bell, from steps taken in the demo only (so
 * the seeded Home does not change): a reminder queued for you, a new
 * assignment, the answer to a completion you sent, and, for someone
 * who confirms, a completion waiting. Titles hold the course only: no
 * score, no reason, no file name, no pay.
 */
const en = createT("en");
const ar = createT("ar");

export function learnNotes(d: DemoData, s: DemoState): NoteRow[] {
  if (s.learnLog.length === 0) return [];
  const view = learnView(d, s);
  const v = viewerOf(d, s);
  const out: NoteRow[] = [];
  const name = (id: string, l: "en" | "ar"): string =>
    view.course(id)?.title[l] ?? id;
  const push = (seq: number, kind: string, on: string, key: "nudge" |
    "assigned" | "confirmed" | "declined" | "toConfirm", courseId: string,
  href: string, extra: Record<string, string> = {}): void => {
    const vars = (l: "en" | "ar") => ({ course: name(courseId, l), ...extra });
    out.push(sessionNote(v.me, `learn:${String(seq)}:${kind}`, on,
      en(`learning.note_${key}`, vars("en")),
      en(`learning.noteBody_${key}`, vars("en")), href,
      { title: ar(`learning.note_${key}`, vars("ar")),
        text: ar(`learning.noteBody_${key}`, vars("ar")) }));
  };
  for (const e of s.learnLog) {
    const mine = "#/learning/mine";
    if (e.kind === "nudge" && e.personId === v.me) {
      push(e.seq, "n", e.on, "nudge", e.courseId, mine);
    } else if (e.kind === "assign" && e.personIds.includes(v.me) &&
      e.by !== v.me) {
      push(e.seq, "a", e.on, "assigned", e.courseIds[0] ?? "", mine);
    } else if (e.kind === "decide" && e.personId === v.me) {
      push(e.seq, "d", e.on, e.decision === "confirm" ? "confirmed"
        : "declined", e.courseId, mine);
    } else if (e.kind === "claim" && canDecide(v, e.by) &&
      view.enrol(e.by, e.courseId)?.state === "review") {
      const who = d.people.person(e.by);
      push(e.seq, "c", e.on, "toConfirm", e.courseId,
        itemHref("learning", keyOf(e.by, e.courseId)),
        { name: who?.name.en ?? e.by });
    }
  }
  return out;
}
