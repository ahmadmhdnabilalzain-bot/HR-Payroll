import type { Action, DemoState } from "../demo/state";
import { benEnabled } from "../benefits/switch";
import { candEnabled } from "../candidateportal/switch";
import { preEnabled } from "../preboarding/state";
import type { B3Feature } from "./mirror";

/**
 * One row per B3 feature: how its own switch reads and how it is set.
 * The Setup page dispatches through the feature's own action, so the
 * feature's own audit line and history stay the single record.
 */
export interface B3Descriptor {
  id: B3Feature;
  on(s: DemoState): boolean;
  set(on: boolean, by: string, at: string): Action;
}

export const B3_DESCRIPTORS: readonly B3Descriptor[] = [
  { id: "preboarding", on: (s) => preEnabled(s),
    set: (on, by, at) => ({ type: "pre-settings", by, on: at,
      enabled: on }) },
  { id: "candidate", on: (s) => candEnabled(s),
    set: (on, by, at) => ({ type: "cand-settings", by, on: at,
      enabled: on }) },
  { id: "benefits", on: (s) => benEnabled(s),
    set: (on, by, at) => ({ type: "ben-settings", by, on: at,
      enabled: on }) },
];
