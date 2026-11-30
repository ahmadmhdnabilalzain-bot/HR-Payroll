import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { engageAudit } from "./audit";
import {
  ENGAGE_INITIAL,
  type EngageAction,
  type EngageSlice,
  reduceEngage,
} from "./state";
import { recognitionTile } from "./tile";

declare module "../demo/state" {
  interface DemoState extends EngageSlice {}
  interface ActionMap { engage: EngageAction }
  interface SectionMap { engage: true }
}

const TYPES = { "engage-survey": true, "engage-answer": true,
  "engage-kudo": true, "engage-hide": true, "engage-unhide": true } as const;

/**
 * Engagement: the survey builder with anonymous results under the shared
 * group-size rule, and the recognition wall (thanks between colleagues,
 * no cash value). Routes `#/engage/...` (EngageView.tsx); every step is
 * an action in state.ts with its audit line in audit.ts; the seed is in
 * seed.ts. The weekly pulse is untouched and stays in the intel module.
 */
export default defineModule({
  id: "engage",
  title: "Engagement: surveys and recognition",
  sections: ["engage"],
  slices: () => [
    slice<EngageAction>({ id: "engage", initial: ENGAGE_INITIAL,
      types: TYPES, reduce: reduceEngage }),
  ],
  areas: () => [{ group: "engage", areas: AREAS }],
  audit: () => [audit<EngageAction>(TYPES, (a, c) => engageAudit(a, c))],
  tiles: () => [{ id: "recognition", boards: ["hr", "gm", "manager"],
    provide: (d, s) => recognitionTile(d, s) }],
});
