import { audit, defineModule, slice } from "../kernel/define";
import {
  REC_INITIAL,
  type RecAction,
  type RecSlice,
  reduceRec,
} from "../demo/recruiting-state";
import { type ItemKind } from "../item/href";
import { AREAS as RECRUITING_AREAS } from "../nav/areas/recruiting";
import {
  recCandidate,
  recInterview,
  recOffer,
  recReminder,
  recRequisition,
} from "../item/resolve-recruiting";
import { recAudit } from "./audit";
import { recruitingNotes, recruitingTasks } from "./tasks";

declare module "../demo/state" {
  interface DemoState extends RecSlice {}
  interface ActionMap { recruiting: RecAction }
}
declare module "../item/href" {
  interface ItemKindMap { "rec-requisition": true }
  interface ItemKindMap { "rec-candidate": true }
  interface ItemKindMap { "rec-interview": true }
  interface ItemKindMap { "rec-offer": true }
  interface ItemKindMap { "rec-reminder": true }
}
declare module "../item/types" {
  interface FixMap {
    rec: { kind: "rec"; item: ItemKind; id: string };
  }
}

export default defineModule({
  id: "recruiting",
  itemKinds: [
    "rec-requisition",
    "rec-candidate",
    "rec-interview",
    "rec-offer",
    "rec-reminder",
  ],
  slices: () => [
    slice<RecAction>({ id: "recruiting", initial: REC_INITIAL,
      types: {
        "rec": true,
      },
      reduce: reduceRec }),
  ],
  areas: () => [{ group: "recruiting", areas: RECRUITING_AREAS }],
  resolvers: () => ({
    "rec-requisition": recRequisition,
    "rec-candidate": recCandidate,
    "rec-interview": recInterview,
    "rec-offer": recOffer,
    "rec-reminder": recReminder,
  }),
  audit: () => [
    audit<RecAction>({
      "rec": true,
    }, (a, c) =>
      recAudit(a, c.s, c.d, c.make, c.who)),
  ],
  notes: () => [
    { id: "recruiting", place: "main",
      provide: (d, s) => recruitingNotes(d, s) },
  ],
  tasks: () => [
    { id: "recruiting",
      provide: (d, s) => recruitingTasks(d, s) },
  ],
});
