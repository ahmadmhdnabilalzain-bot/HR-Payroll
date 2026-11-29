import { audit, defineModule, slice } from "../kernel/define";
import {
  IT_INITIAL,
  type ItAction,
  type ItSlice,
  reduceIt,
} from "../demo/it-state";
import { AREAS as IT_AREAS } from "../nav/areas/it";
import { itAudit } from "./audit";
import { itNotes } from "./model";

declare module "../demo/state" {
  interface DemoState extends ItSlice {}
  interface ActionMap { it: ItAction }
  interface SectionMap { it: true }
}

export default defineModule({
  id: "it",
  sections: ["it"],
  slices: () => [
    slice<ItAction>({ id: "it", initial: IT_INITIAL,
      types: {
        "it-log": true, "it-unlog": true,
      },
      reduce: reduceIt }),
  ],
  areas: () => [{ group: "it", areas: IT_AREAS }],
  audit: () => [
    audit<ItAction>({
      "it-log": true, "it-unlog": true,
    }, (a, c) =>
      itAudit(a, c.s, c.d, c.make, c.who)),
  ],
  notes: () => [
    { id: "it", place: "main",
      provide: (d, s) => itNotes(d, s) },
  ],
});
