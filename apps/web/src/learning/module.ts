import { defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { learnAudit } from "./audit";
import { learnNotes } from "./feeds";
import { learningItem } from "./item";
import {
  LEARN_INITIAL,
  reduceLearn,
  type LearnAction,
  type LearnSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends LearnSlice {}
  interface ActionMap { learning: LearnAction }
  interface SectionMap { learning: true }
}
declare module "../item/href" {
  interface ItemKindMap { learning: true }
}
declare module "../item/types" {
  interface FixMap { learning: { kind: "learning"; id: string } }
}

/**
 * Learning (an LMS): the course catalogue, assigning and self-enrolling,
 * learning paths, completion with proof that HR or a manager confirms
 * or declines, certificate records, expiring mandatory trainings with a
 * reminder, the manager's team view and the reports. It owns the
 * section `#/learning` and the item kind `learning`. Where to look:
 * model.ts (the picture), select.ts (the counts), check.ts (the
 * refusals), LearningView.tsx (the routes).
 */
export default defineModule({
  id: "learning",
  title: "Learning: courses, paths and certificates",
  sections: ["learning"],
  itemKinds: ["learning"],
  slices: () => [
    slice<LearnAction>({ id: "learning", initial: LEARN_INITIAL,
      types: { "learn-log": true, "learn-unlog": true },
      reduce: reduceLearn }),
  ],
  areas: () => [{ group: "learning", areas: AREAS }],
  resolvers: () => ({ learning: learningItem }),
  audit: () => [learnAudit()],
  notes: () => [{ id: "learning", place: "main",
    provide: (d, s) => learnNotes(d, s) }],
});
