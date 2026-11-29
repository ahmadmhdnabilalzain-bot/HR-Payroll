import { audit, defineModule, slice } from "../kernel/define";
import {
  DOCREAD_INITIAL,
  type DocreadAction,
  type DocreadSlice,
  reduceDocread,
} from "./docread-state";
import { docreadAudit } from "./audit";
import { AREAS as DOCREAD_AREAS } from "../nav/areas/docread";

declare module "../demo/state" {
  interface DemoState extends DocreadSlice {}
  interface ActionMap { docread: DocreadAction }
  interface SectionMap { docread: true }
}

export default defineModule({
  id: "docread",
  sections: ["docread"],
  slices: () => [
    slice<DocreadAction>({ id: "docread", initial: DOCREAD_INITIAL,
      types: {
        "docread-add": true, "docread-edit": true, "docread-target": true,
        "docread-reason": true, "docread-prepare": true,
        "docread-unprepare": true, "docread-handover": true,
        "docread-decide": true, "docread-undecide": true,
        "docread-remove": true,
      },
      reduce: reduceDocread }),
  ],
  areas: () => [
    { group: "docread", areas: DOCREAD_AREAS },
  ],
  audit: () => [
    audit<Extract<DocreadAction, { type: "docread-add" |
      "docread-prepare" | "docread-unprepare" | "docread-handover" |
      "docread-decide" | "docread-undecide" | "docread-remove" }>>({
      "docread-add": true, "docread-prepare": true, "docread-unprepare": true,
      "docread-handover": true, "docread-decide": true,
      "docread-undecide": true, "docread-remove": true,
    }, (a, c) =>
      docreadAudit(a, c.s, c.make, c.who)),
  ],
});
