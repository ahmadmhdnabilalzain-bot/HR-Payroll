import { audit, defineModule, slice } from "../../kernel/define";
import { AREAS } from "./areas";
import { assessAudit } from "./audit";
import {
  ASSESS_INITIAL,
  type AssessAction,
  type AssessSlice,
  reduceAssess,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends AssessSlice {}
  interface ActionMap { assess: AssessAction }
  interface SectionMap { "talent-assess": true }
}

const TYPES = { "assess-do": true, "assess-undo": true } as const;

/**
 * Interviews and skill assessments (LEDGER 24bh, 24dm). No video is
 * held: a slot carries the link of the client's own meeting tool.
 * Scorecards, question sets with an automatic score, and a results page
 * per candidate. Nothing here touches pay, the ledger or the Home.
 */
export default defineModule({
  id: "talentx-assess",
  title: "Interviews and assessments",
  sections: ["talent-assess"],
  slices: () => [
    slice<AssessAction>({ id: "assess", initial: ASSESS_INITIAL,
      types: TYPES, reduce: reduceAssess }),
  ],
  areas: () => [{ group: "assess", areas: AREAS }],
  audit: () => [audit<AssessAction>(TYPES, (a, c) => assessAudit(a, c))],
});
