import { audit, defineModule, slice } from "../kernel/define";
import {
  OKR_INITIAL,
  type OkrAction,
  type OkrSlice,
  reduceOkr,
} from "../demo/okr-state";
import { AREAS as OKR_AREAS } from "../nav/areas/okr";
import { okrItem } from "./item";
import { okrAudit } from "./audit";
import { checkinsHomeTile } from "./homeTile";
import { okrNotes } from "./notes";

declare module "../demo/state" {
  interface DemoState extends OkrSlice {}
  interface ActionMap { okr: OkrAction }
  interface SectionMap { okr: true }
}
declare module "../item/href" {
  interface ItemKindMap { okr: true }
}
declare module "../item/types" {
  interface FixMap {
    okr: { kind: "okr"; krId: string };
  }
}

export default defineModule({
  id: "okr",
  sections: ["okr"],
  itemKinds: ["okr"],
  slices: () => [
    slice<OkrAction>({ id: "okr", initial: OKR_INITIAL,
      types: {
        "okr-log": true, "okr-unlog": true,
      },
      reduce: reduceOkr }),
  ],
  areas: () => [{ group: "okr", areas: OKR_AREAS }],
  resolvers: () => ({
    okr: okrItem,
  }),
  audit: () => [
    audit<OkrAction>({
      "okr-log": true, "okr-unlog": true,
    }, (a, c) =>
      okrAudit(a, c.s, c.d, c.make, c.who)),
  ],
  notes: () => [
    { id: "okr", place: "main",
      provide: (d, s) => okrNotes(d, s) },
  ],
  tiles: () => [
    { id: "my-checkins", boards: ["manager"],
      provide: (d, s, lang) => checkinsHomeTile(d, s, lang) },
  ],
});
