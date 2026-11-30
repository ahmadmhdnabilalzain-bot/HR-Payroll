// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../../kernel/define";
import { AREAS } from "./areas";
import { successionAudit } from "./audit";
import {
  reduceSucc,
  SUCC_INITIAL,
  type SuccAction,
  type SuccSlice,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends SuccSlice {}
  interface ActionMap { succession: SuccAction }
  interface SectionMap { "talent-succession": true }
}

const TYPES = { "succ-do": true, "succ-undo": true } as const;

/**
 * Succession planning and talent pools (PER-023), a talent extra that
 * is off until HR or the General manager switches it on. Critical
 * roles, successors with readiness, bench strength, talent pools and
 * reports; no pay is held or shown.
 */
export default defineModule({
  id: "talentx-succession",
  title: "Succession and talent pools",
  sections: ["talent-succession"],
  slices: () => [
    slice<SuccAction>({ id: "succession", initial: SUCC_INITIAL,
      types: TYPES, reduce: reduceSucc }),
  ],
  areas: () => [{ group: "succession", areas: AREAS }],
  audit: () => [audit<SuccAction>(TYPES, (a, c) => successionAudit(a, c))],
});
