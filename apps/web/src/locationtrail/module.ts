import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { locTrailAudit } from "./audit";
import {
  LT_INITIAL,
  reduceLocTrail,
  type LtAction,
  type LtSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends LtSlice {}
  interface ActionMap { locTrail: LtAction }
  interface SectionMap { trail: true }
}

const TYPES = { "lt-company": true, "lt-retention": true,
  "lt-purge": true, "lt-consent": true, "lt-sample": true } as const;

/**
 * Continuous location punching for field staff (B6-2): a company
 * switch, each person's recorded agreement with a visible indicator,
 * points from the Demo location source during the shift, the day trail
 * as a list (no map), the retention limit with "delete samples older
 * than", and an HR-only view. It owns the section `#/trail`. OFF by
 * default for the company and for every person, so the default story
 * is unchanged. Separate from the work-from-home agent.
 */
export default defineModule({
  id: "locationtrail",
  title: "Continuous location punching",
  sections: ["trail"],
  slices: () => [
    slice<LtAction>({ id: "locationtrail", initial: LT_INITIAL,
      types: TYPES, reduce: reduceLocTrail }),
  ],
  areas: () => [{ group: "locationtrail", areas: AREAS }],
  audit: () => [audit<LtAction>(TYPES, (a, c) => locTrailAudit(a, c))],
});
