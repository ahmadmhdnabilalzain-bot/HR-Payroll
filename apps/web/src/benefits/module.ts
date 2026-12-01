import { defineModule, slice } from "../kernel/define";
import {
  BEN_SWITCH_INITIAL,
  type BenSwitchAction,
  type BenSwitchSlice,
  benSwitchAudit,
  reduceBenSwitch,
} from "./switch";

declare module "../demo/state" {
  interface DemoState extends BenSwitchSlice {}
  interface ActionMap { benefits: BenSwitchAction }
}

/** Benefits and perks (B3-B3). Off by default; records only. */
export default defineModule({
  id: "benefits",
  slices: () => [
    slice<BenSwitchAction>({ id: "benefits", initial: BEN_SWITCH_INITIAL,
      types: { "ben-settings": true }, reduce: reduceBenSwitch }),
  ],
  audit: () => [benSwitchAudit()],
});
