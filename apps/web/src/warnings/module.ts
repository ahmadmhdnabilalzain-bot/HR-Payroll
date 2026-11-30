import { defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { warnAudit } from "./audit";
import { warnNotes, warnTasks } from "./feeds";
import { warningItem } from "./item";
import {
  reduceWarn,
  WARN_INITIAL,
  type WarnAction,
  type WarnSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends WarnSlice {}
  interface ActionMap { warnings: WarnAction }
  interface SectionMap { warnings: true }
}
declare module "../item/href" {
  interface ItemKindMap { warning: true }
}
declare module "../item/types" {
  interface FixMap { warning: { kind: "warning"; id: string } }
}

/**
 * Warnings from attendance (24ce): per-client rules that suggest a
 * warning letter, which HR signs off, books or declines (never
 * automatic); the letter template, the case record with the person's
 * statement, a grievance and its outcome; the history on the person's
 * file. It owns the section `#/warnings` and the item kind `warning`.
 */
export default defineModule({
  id: "warnings",
  sections: ["warnings"],
  itemKinds: ["warning"],
  slices: () => [
    slice<WarnAction>({ id: "warnings", initial: WARN_INITIAL,
      types: { "warn-book": true, "warn-decline": true,
        "warn-statement": true, "warn-letter": true, "warn-issue": true,
        "warn-grieve": true, "warn-answer": true, "warn-revoke": true,
        "warn-settings": true, "warn-sick-open": true,
        "warn-sick-evidence": true, "warn-sick-decide": true },
      reduce: reduceWarn }),
  ],
  areas: () => [{ group: "warnings", areas: AREAS }],
  resolvers: () => ({ warning: warningItem }),
  audit: () => [warnAudit()],
  notes: () => [{ id: "warnings", place: "main",
    provide: (d, s) => warnNotes(d, s) }],
  tasks: () => [{ id: "warnings",
    provide: (d, s) => warnTasks(d, s) }],
});
