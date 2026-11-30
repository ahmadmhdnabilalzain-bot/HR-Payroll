import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import type { NoteRow, TaskRow } from "../kernel/define";

/** Bell and To-do rows for what waits for a person (stub, area 5). */
export const purchaseNotes = (_d: DemoData, _s: DemoState):
  readonly NoteRow[] => [];
export const purchaseTasks = (_d: DemoData, _s: DemoState):
  readonly TaskRow[] => [];
/** The number a nav row shows: what waits for this person. */
export const waitingCount = (_s: DemoState, _me: string): number => 0;
