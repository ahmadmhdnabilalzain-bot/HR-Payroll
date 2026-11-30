import { defineModule, slice } from "../kernel/define";
import { r360Audit } from "./audit";
import { AREAS as REVIEW360_AREAS } from "./areas";
import {
  R360_INITIAL,
  type R360Action,
  type R360Slice,
  reduceR360,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends R360Slice {}
  interface ActionMap { review360: R360Action }
  interface SectionMap { review360: true }
}

/**
 * 360 feedback and the nine-box (people extras). It owns the section
 * `#/review360`, one state slice (an append-only log, state.ts) and
 * two small hooks into the appraisal screens: a "Nine-box" tab in the
 * cycle's calibration and a read-only 360 line in a review. Look in
 * view.ts for how cycles are worked out, aggregate.ts for the
 * anonymity rules and ninebox.ts for the grid.
 */
export default defineModule({
  id: "review360",
  title: "360 feedback and nine-box",
  sections: ["review360"],
  slices: () => [
    slice<R360Action>({ id: "review360", initial: R360_INITIAL,
      types: { "r360-log": true, "r360-unlog": true },
      reduce: reduceR360 }),
  ],
  areas: () => [{ group: "review360", areas: REVIEW360_AREAS }],
  audit: () => [r360Audit()],
});
