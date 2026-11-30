import { defineModule, slice } from "../kernel/define";
import { pensionAudit } from "./audit";
import {
  PENSION_INITIAL,
  type PensionAction,
  type PensionSlice,
  reducePension,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends PensionSlice {}
  interface ActionMap { pension: PensionAction }
}

/**
 * Pension (GPSSA) and DEWS (DIFC) for the pay run: the settings
 * `Compute pension` and `DIFC employer` (both off by default) and the
 * per-person cohort record. It adds one state slice and one audit
 * writer; its pages are tabs of existing sections.
 */
export default defineModule({
  id: "pension",
  slices: () => [
    slice<PensionAction>({ id: "pension", initial: PENSION_INITIAL,
      types: { pension: true }, reduce: reducePension }),
  ],
  audit: () => [pensionAudit()],
});
