import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as INS_AREAS } from "./areas";
import { insightsAudit } from "./audit";
import { INS_INITIAL, type InsSlice } from "./model";
import { INS_ACTIONS, reduceIns, type InsAction } from "./state";

declare module "../demo/state" {
  interface DemoState extends InsSlice {}
  interface ActionMap { insights: InsAction }
  interface SectionMap { insights: true }
}

const TYPES = Object.fromEntries(INS_ACTIONS.map((t) => [t, true])) as
  Record<InsAction["type"], true>;

/**
 * Website and social media insights (LEDGER 24dc, 24dd): two dashboards
 * and their reports, fed only by a CSV the company imports from its own
 * accounts, or by a labelled demo source. `#/insights/website`,
 * `#/insights/social` and `#/insights/import`. Nothing is fetched,
 * nobody is followed, no cookie or tracking code is added.
 */
export default defineModule({
  id: "insights",
  title: "Insights",
  sections: ["insights"],
  slices: () => [
    slice<InsAction>({ id: "insights", initial: INS_INITIAL, types: TYPES,
      reduce: reduceIns }),
  ],
  areas: () => [{ group: "insights", areas: INS_AREAS }],
  audit: () => [audit<InsAction>(TYPES, (a, c) => insightsAudit(a, c))],
});
