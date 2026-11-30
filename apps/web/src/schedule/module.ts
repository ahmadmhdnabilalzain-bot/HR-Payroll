import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as SCHEDULE_AREAS } from "./areas";
import { schedAudit } from "./audit";
import { schedNotes } from "./notes";
import {
  SCHED_INITIAL,
  reduceSched,
  type SchedAction,
  type SchedSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends SchedSlice {}
  interface ActionMap { schedule: SchedAction }
  interface SectionMap { schedule: true }
}

const TYPES = { "sched-add": true, "sched-pause": true,
  "sched-resume": true, "sched-delete": true, "sched-run": true } as const;

/**
 * Scheduled reports (a report or a saved view, on a rhythm, to people
 * and roles of the demo, queued to the in-app inbox). One folder; see
 * derive.ts for what is worked out and state.ts for what is stored.
 */
export default defineModule({
  id: "schedule",
  sections: ["schedule"],
  slices: () => [
    slice<SchedAction>({ id: "schedule", initial: SCHED_INITIAL,
      types: TYPES, reduce: reduceSched }),
  ],
  areas: () => [{ group: "schedule", areas: SCHEDULE_AREAS }],
  audit: () => [
    audit<SchedAction>(TYPES, (a, c) =>
      schedAudit(a, c.s, c.d, c.make, c.who)),
  ],
  notes: () => [
    { id: "schedule", place: "main",
      provide: (d, s) => schedNotes(d, s) },
  ],
});
