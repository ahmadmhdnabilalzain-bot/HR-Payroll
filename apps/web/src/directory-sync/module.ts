import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { dirAudit } from "./audit";
import { dirNotes, dirTasks } from "./notes";
import { DIR_INITIAL, type DirSlice } from "./model";
import { DIR_ACTIONS, reduceDir, type DirAction } from "./state";

declare module "../demo/state" {
  interface DemoState extends DirSlice {}
  interface ActionMap { directorySync: DirAction }
  interface SectionMap { "directory-sync": true }
}

const TYPES = Object.fromEntries(DIR_ACTIONS.map((t) => [t, true])) as
  Record<DirAction["type"], true>;

/**
 * Directory sync (P1): keeps people and groups in step with the bank's
 * directory, through one connector interface with two Demo connectors.
 * Off by default (the feature switch). A preview is prepared by HR,
 * signed off by IT, and only then applied. Nothing is ever deleted; a
 * leaver's account is proposed for disable, never disabled on its own.
 * Pages: `#/directory-sync/setup`, `/run` and `/log`.
 */
export default defineModule({
  id: "directory-sync",
  sections: ["directory-sync"],
  slices: () => [
    slice<DirAction>({ id: "directory-sync", initial: DIR_INITIAL,
      types: TYPES, reduce: reduceDir }),
  ],
  areas: () => [{ group: "directory-sync", areas: AREAS }],
  audit: () => [audit<DirAction>(TYPES, (a, c) => dirAudit(a, c))],
  notes: () => [{ id: "directory-sync", place: "main",
    provide: (d, s) => dirNotes(d, s) }],
  tasks: () => [{ id: "directory-sync",
    provide: (d, s) => dirTasks(d, s) }],
});
