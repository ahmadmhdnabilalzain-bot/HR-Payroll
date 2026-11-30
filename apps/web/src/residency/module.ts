// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "../nav/areas/residency";
import { residencyAudit } from "./audit";
import { RESIDENCY_INITIAL, type ResidencySlice } from "./model";
import {
  reduceResidency,
  RESIDENCY_ACTIONS,
  type ResidencyAction,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends ResidencySlice {}
  interface ActionMap { residency: ResidencyAction }
  interface SectionMap { residency: true }
}

const TYPES = Object.fromEntries(RESIDENCY_ACTIONS.map((t) => [t, true])) as
  Record<ResidencyAction["type"], true>;

/**
 * SEC-019: where the company says its data is kept (not stated by
 * default). A record only: it moves no data and says nothing about a
 * provider.
 */
export default defineModule({
  id: "residency",
  sections: ["residency"],
  slices: () => [
    slice<ResidencyAction>({ id: "residency", initial: RESIDENCY_INITIAL,
      types: TYPES, reduce: reduceResidency }),
  ],
  areas: () => [{ group: "residency", areas: AREAS }],
  audit: () => [audit<ResidencyAction>(TYPES,
    (a, c) => residencyAudit(a, c))],
});
