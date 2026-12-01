import { audit, defineModule, slice } from "../../kernel/define";
import { AREAS } from "./areas";
import { devplanAudit } from "./audit";
import {
  DEV_INITIAL,
  reduceDev,
  type DevAction,
  type DevSlice,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends DevSlice {}
  interface ActionMap { devplan: DevAction }
  interface SectionMap { "talent-devplan": true }
}

const TYPES = { "devp-do": true, "devp-undo": true } as const;

/**
 * Development plans, a talent extra that is off until HR or the General
 * manager switches it on. One plan per person: goals, skills to grow,
 * dated actions, check-ins and a sign-off by the line manager and the
 * employee. No pay is held or shown.
 */
export default defineModule({
  id: "talentx-devplan",
  title: "Development plans",
  sections: ["talent-devplan"],
  slices: () => [
    slice<DevAction>({ id: "devplan", initial: DEV_INITIAL,
      types: TYPES, reduce: reduceDev }),
  ],
  areas: () => [{ group: "devplan", areas: AREAS }],
  audit: () => [audit<DevAction>(TYPES, (a, c) => devplanAudit(a, c))],
});
