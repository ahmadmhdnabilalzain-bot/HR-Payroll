import { defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { benWriteAudit } from "./audit";
import {
  BEN_INITIAL,
  BEN_TYPES,
  reduceBen,
  type BenAction,
  type BenSlice,
} from "./state";
import { benSwitchAudit } from "./switch";

declare module "../demo/state" {
  interface DemoState extends BenSlice {}
  interface ActionMap { benefits: BenAction }
  interface SectionMap { benefits: true }
}

/** Benefits and perks (B3-B3, B3-P3). Off by default; records only. */
export default defineModule({
  id: "benefits",
  sections: ["benefits"],
  slices: () => [
    slice<BenAction>({ id: "benefits", initial: BEN_INITIAL,
      types: BEN_TYPES, reduce: reduceBen }),
  ],
  areas: () => [{ group: "people", areas: AREAS }],
  audit: () => [benSwitchAudit(), benWriteAudit()],
});
