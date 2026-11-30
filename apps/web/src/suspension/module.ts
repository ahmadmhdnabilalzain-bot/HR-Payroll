import { defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { suspAudit } from "./audit";
import { suspNotes, suspTasks } from "./feeds";
import { suspensionItem } from "./item";
import {
  reduceSusp,
  SUSP_INITIAL,
  type SuspAction,
  type SuspSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends SuspSlice {}
  interface ActionMap { suspension: SuspAction }
  interface SectionMap { suspension: true }
}
declare module "../item/href" {
  interface ItemKindMap { suspension: true }
}
declare module "../item/types" {
  interface FixMap { suspension: { kind: "suspension"; id: string } }
}

/**
 * Suspension as a lifecycle state (PEO-025). HR opens it with a reason
 * category, a first day, a review date and a note; the General manager
 * signs off, declines or takes it back; HR lifts it with a date and an
 * outcome. On the review date a task reminds HR. The pay effect follows
 * the client's own policy (default: no change) and is a figure only,
 * never applied to the pay run. It owns the section `#/suspension` and
 * the item kind `suspension`.
 */
export default defineModule({
  id: "suspension",
  title: "Suspension",
  sections: ["suspension"],
  itemKinds: ["suspension"],
  slices: () => [
    slice<SuspAction>({ id: "suspension", initial: SUSP_INITIAL,
      types: { "susp-open": true, "susp-signoff": true,
        "susp-decline": true, "susp-takeback": true, "susp-lift": true,
        "susp-review": true, "susp-policy": true },
      reduce: reduceSusp }),
  ],
  areas: () => [{ group: "suspension", areas: AREAS }],
  resolvers: () => ({ suspension: suspensionItem }),
  audit: () => [suspAudit()],
  notes: () => [{ id: "suspension", place: "main",
    provide: (d, s) => suspNotes(d, s) }],
  tasks: () => [{ id: "suspension",
    provide: (d, s) => suspTasks(d, s) }],
});
