import { defineModule, slice } from "../../kernel/define";
import {
  PAPERS_INITIAL,
  type PapersAction,
  type PapersSlice,
  reducePapers,
} from "../../demo/papers-state";
import {
  EID_INITIAL,
  type EidAction,
  type EidSlice,
  reduceEid,
} from "../../demo/eid-state";
import { AREAS as PEOPLE_PAPERS_AREAS } from "../../nav/areas/people-papers";

declare module "../../demo/state" {
  interface DemoState extends PapersSlice, EidSlice {}
  interface ActionMap { papers: PapersAction }
  interface ActionMap { eid: EidAction }
}

export default defineModule({
  id: "people-papers",
  slices: () => [
    slice<PapersAction>({ id: "papers", initial: PAPERS_INITIAL,
      types: {
        "paper-step": true, "paper-decline": true, "paper-undo": true,
        "request-new": true,
        "paper-remind": true,
      },
      reduce: reducePapers }),
    slice<EidAction>({ id: "eid", initial: EID_INITIAL,
      types: {
        "eid-hide": true, "eid-show": true,
      },
      reduce: reduceEid }),
  ],
  areas: () => [{ group: "people-papers", areas: PEOPLE_PAPERS_AREAS }],
});
