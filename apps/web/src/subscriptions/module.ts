import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as SUBS_AREAS } from "./areas";
import { subsAudit } from "./audit";
import type { SubsSlice } from "./model";
import { reduceSubs, SUBS_INITIAL, SUBS_TYPES, type SubsAction }
  from "./state";
import { subsNotes, subsTasks } from "./work";

declare module "../demo/state" {
  interface DemoState extends SubsSlice {}
  interface ActionMap { subs: SubsAction }
  interface SectionMap { subscriptions: true }
}

const TYPES = Object.fromEntries(SUBS_TYPES.map((t) => [t, true])) as
  Record<SubsAction["type"], true>;

export default defineModule({
  id: "subscriptions",
  title: "Subscriptions and recurring billing",
  sections: ["subscriptions"],
  slices: () => [
    slice<SubsAction>({ id: "subs", initial: { subs: SUBS_INITIAL },
      types: TYPES, reduce: reduceSubs }),
  ],
  areas: () => [{ group: "subscriptions", areas: SUBS_AREAS }],
  audit: () => [audit<SubsAction>(TYPES, (a, c) => subsAudit(a, c))],
  notes: () => [
    { id: "subscriptions", place: "main",
      provide: (d, s) => subsNotes(d, s) },
  ],
  tasks: () => [
    { id: "subscriptions", provide: (d, s) => subsTasks(d, s) },
  ],
});
