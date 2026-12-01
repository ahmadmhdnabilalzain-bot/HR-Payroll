// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../../kernel/define";
import { talentSwitchAudit } from "./audit";
import {
  reduceTalentSwitch,
  TALENT_SWITCH_INITIAL,
  type TalentSwitchAction,
  type TalentSwitchSlice,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends TalentSwitchSlice {}
  interface ActionMap { talentswitch: TalentSwitchAction }
  interface SectionMap { "talent-extras": true }
}

const TYPES = { "talent-switch": true, "talent-switch-undo": true } as const;

/**
 * The switches of the four talent extras (LEDGER 24dm). The area id
 * `talentsw.setup` is not a feature id, so it is always listed; the
 * four features' own areas are hidden by talentx/switch/mirror.ts.
 */
export default defineModule({
  id: "talentx-switch",
  title: "Talent extras",
  sections: ["talent-extras"],
  slices: () => [
    slice<TalentSwitchAction>({ id: "talentswitch",
      initial: TALENT_SWITCH_INITIAL, types: TYPES,
      reduce: reduceTalentSwitch }),
  ],
  areas: () => [{ group: "talentsw", areas: [
    { id: "talentsw.setup", section: "setup", group: "people",
      label: { en: "Talent extras", ar: "إضافات المواهب" },
      status: "live", archetype: "custom", roles: ["hr", "gm"],
      noIt: true, route: { section: "talent-extras" },
      keywords: "talent extras switch on off interviews assessments " +
        "background check succession pool extras impact review bench " +
        "pay proposals" },
  ] }],
  audit: () => [audit<TalentSwitchAction>(TYPES, (a, c) =>
    talentSwitchAudit(a, c))],
});
