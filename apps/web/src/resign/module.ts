// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import { resignAudit } from "./audit";
import { resignNotes, resignTasks, resignTile, resignWaiting }
  from "./feeds";
import { resignItem } from "./item";
import { waitingFor, rowsOf } from "./model";
import { personFor } from "../demo/time-off";
import {
  RESIGN_INITIAL,
  type ResignAction,
  type ResignSlice,
  reduceResign,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends ResignSlice {}
  interface ActionMap { resign: ResignAction }
  interface SectionMap { resign: true }
}
declare module "../item/href" {
  interface ItemKindMap { resign: true }
}
declare module "../item/types" {
  interface FixMap {
    resign: { kind: "resign"; id: string };
  }
}

/** Resignation: any staff member may send one; a manager, HR or the
 * General manager decides the ones waiting for them. */
const AREAS: readonly Area[] = [
  { id: "me.resign", section: "me", group: "mine",
    label: { en: "Resignation", ar: "الاستقالة" }, status: "live",
    archetype: "custom", roles: ["hr", "gm", "manager", "employee", "it"],
    route: { section: "resign" }, count: (c) => resignWaiting(c.data,
      c.state),
    keywords: "resign resignation notice period last working day leave " +
      "the company quit letter exit" },
];

export default defineModule({
  id: "resign",
  sections: ["resign"],
  itemKinds: ["resign"],
  slices: () => [
    slice<ResignAction>({ id: "resign", initial: RESIGN_INITIAL,
      types: { "resign-new": true, "resign-mark": true,
        "resign-unmark": true, "resign-change": true,
        "resign-change-undo": true },
      reduce: reduceResign }),
  ],
  areas: () => [{ group: "resign", areas: AREAS }],
  resolvers: () => ({ resign: resignItem }),
  audit: () => [
    audit<ResignAction>({ "resign-new": true, "resign-mark": true,
      "resign-unmark": true, "resign-change": true,
      "resign-change-undo": true }, (a, c) =>
      resignAudit(a, c.s, c.d, c.make, c.who)),
  ],
  notes: () => [
    { id: "resign", place: "main", provide: (d, s) => resignNotes(d, s) },
  ],
  tasks: () => [
    { id: "resign", provide: (d, s) => resignTasks(d, s) },
  ],
  tiles: () => [
    { id: "resignations", boards: ["hr", "gm", "manager"],
      when: (d, s) => waitingFor(rowsOf(d, s), personFor(d, s.role))
        .length > 0,
      provide: (d, s) => resignTile(d, s) },
  ],
});
