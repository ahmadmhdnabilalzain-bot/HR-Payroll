import { z } from "zod";
import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { labourAudit } from "./audit";
import { DEFAULT_WARN_DAYS } from "./model";
import { labourItem } from "./resolve";
import {
  LABOUR_INITIAL,
  type LabourAction,
  type LabourSlice,
  reduceLabour,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends LabourSlice {}
  interface ActionMap { labour: LabourAction }
  interface SectionMap { labour: true }
}
declare module "../item/href" {
  interface ItemKindMap { labour: true }
}

const TYPES = { "labour-log": true, "labour-unlog": true } as const;

/**
 * Labour: site crews, their papers and the company's trades (a module
 * for a small or medium company with crews on site; navigation-map
 * rows P49 and S07). On by default for the SME sector (`sectors`),
 * hidden for the other two sectors. The company enters its crews and
 * trades; the page reads the end dates of the papers the app already
 * holds. It records and reminds: it checks no paper with an authority,
 * counts no quota and states nothing about what any rule requires.
 * The one setting: how many days ahead of an end date a paper shows as
 * ending soon.
 */
export default defineModule({
  id: "labour",
  title: "Labour: crews, papers and trades",
  sectors: ["sme"],
  settings: z.object({ warnDays: z.number().int().positive().optional() }),
  defaults: { sme: { warnDays: DEFAULT_WARN_DAYS } },
  sections: ["labour"],
  itemKinds: ["labour"],
  slices: () => [
    slice<LabourAction>({ id: "labour", initial: LABOUR_INITIAL,
      types: TYPES, reduce: reduceLabour }),
  ],
  areas: () => [{ group: "labour", areas: AREAS }],
  resolvers: () => ({ labour: labourItem }),
  audit: () => [audit<LabourAction>(TYPES, (a, c) => labourAudit(a, c))],
});
