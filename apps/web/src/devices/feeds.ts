import { hrefOf } from "../demo/route";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { sessionNote } from "../home/inbox/session-rows";
import { createT } from "../i18n/t";
import type { NoteRow } from "../kernel/define";

const en = createT("en");
const ar = createT("ar");

/**
 * One bell row for HR while device punches wait to be matched. Nothing
 * waits in a fresh demo, so the untouched story's Home is unchanged.
 */
export function devNotes(d: DemoData, s: DemoState): NoteRow[] {
  if (s.role !== "hr") return [];
  const n = s.devicePunches.filter((p) => p.state === "awaiting").length;
  if (n === 0) return [];
  const me = personFor(d, s.role);
  return [sessionNote(me, `dev-await-${s.deviceSeq}`, d.people.asOf,
    en("devices.noteTitle"), en("devices.noteText", { n }),
    hrefOf("devices", "match"),
    { title: ar("devices.noteTitle"), text: ar("devices.noteText",
      { n }) })];
}
