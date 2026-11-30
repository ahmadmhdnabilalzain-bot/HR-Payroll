import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import type { NoteRow, TaskRow } from "../kernel/define";

/**
 * The bell and To-do rows for meetings (owned by the integration
 * work): an invite for each invited person, a reply for the organiser,
 * reminders on the day. Seeded meetings send nothing, so the untouched
 * demo's counts do not move.
 */
export function meetingNotes(_d: DemoData, _s: DemoState): NoteRow[] {
  return [];
}

export function meetingTasks(_d: DemoData, _s: DemoState): TaskRow[] {
  return [];
}
