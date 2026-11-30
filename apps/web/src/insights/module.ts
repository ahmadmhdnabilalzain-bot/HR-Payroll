import { audit, defineModule, slice } from "../kernel/define";
import { alertNotes } from "./alerts-notes";
import { AREAS as INS_AREAS } from "./areas";
import { AREAS_ANALYSIS } from "./areas-analysis";
import { AREAS_RULES } from "./areas-rules";
import { AREAS_SCHED } from "./areas-sched";
import { AREAS_SEATS } from "./areas-seats";
import { AREAS_VIEWS } from "./areas-views";
import { insightsAudit } from "./audit";
import { INS_INITIAL, type InsSlice } from "./model";
import { reduceRules, RULES_ACTIONS, RULES_INITIAL, type RulesAction,
  type RulesSlice } from "./rules";
import { rulesAudit } from "./rules-audit";
import { reduceSched, SCHED_ACTIONS, SCHED_INITIAL, type SchedAction,
  type SchedSlice } from "./sched";
import { schedAudit } from "./sched-audit";
import { reduceSeats, SEATS_ACTIONS, SEATS_INITIAL, type SeatsAction,
  type SeatsSlice } from "./seats";
import { seatsAudit } from "./seats-audit";
import { INS_ACTIONS, reduceIns, type InsAction } from "./state";
import { reduceViews, VIEWS_ACTIONS, VIEWS_INITIAL, type ViewsAction,
  type ViewsSlice } from "./views";
import { viewsAudit } from "./views-audit";

declare module "../demo/state" {
  interface DemoState extends InsSlice, SchedSlice, ViewsSlice, RulesSlice,
    SeatsSlice {}
  interface ActionMap {
    insights: InsAction;
    insSched: SchedAction;
    insViews: ViewsAction;
    insRules: RulesAction;
    insSeats: SeatsAction;
  }
  interface SectionMap { insights: true }
}

const types = <A extends { type: string }>(list: readonly A["type"][]) =>
  Object.fromEntries(list.map((t) => [t, true])) as Record<A["type"], true>;
const TYPES = types<InsAction>(INS_ACTIONS);
const T_SCHED = types<SchedAction>(SCHED_ACTIONS);
const T_VIEWS = types<ViewsAction>(VIEWS_ACTIONS);
const T_RULES = types<RulesAction>(RULES_ACTIONS);
const T_SEATS = types<SeatsAction>(SEATS_ACTIONS);

/**
 * Website and social media insights (LEDGER 24dc, 24dd, and the deeper
 * phases of 24dp): dashboards, analysis pages, a source registry with
 * scheduled imports, saved views, alert rules to the in-app inbox,
 * per-seat permissions and a privacy page. Fed only by a CSV the
 * company imports from its own accounts, or by a labelled demo source.
 * Nothing is fetched, nobody is followed, no cookie or tracking code
 * is added. `#/insights/...`.
 */
export default defineModule({
  id: "insights",
  title: "Insights",
  sections: ["insights"],
  slices: () => [
    slice<InsAction>({ id: "insights", initial: INS_INITIAL, types: TYPES,
      reduce: reduceIns }),
    slice<SchedAction>({ id: "insights-sched", initial: SCHED_INITIAL,
      types: T_SCHED, reduce: reduceSched }),
    slice<ViewsAction>({ id: "insights-views", initial: VIEWS_INITIAL,
      types: T_VIEWS, reduce: reduceViews }),
    slice<RulesAction>({ id: "insights-rules", initial: RULES_INITIAL,
      types: T_RULES, reduce: reduceRules }),
    slice<SeatsAction>({ id: "insights-seats", initial: SEATS_INITIAL,
      types: T_SEATS, reduce: reduceSeats }),
  ],
  areas: () => [{ group: "insights", areas: [...INS_AREAS,
    ...AREAS_ANALYSIS, ...AREAS_VIEWS, ...AREAS_SCHED, ...AREAS_RULES,
    ...AREAS_SEATS] }],
  audit: () => [
    audit<InsAction>(TYPES, (a, c) => insightsAudit(a, c)),
    audit<SchedAction>(T_SCHED, (a, c) => schedAudit(a, c)),
    audit<ViewsAction>(T_VIEWS, (a, c) => viewsAudit(a, c)),
    audit<RulesAction>(T_RULES, (a, c) => rulesAudit(a, c)),
    audit<SeatsAction>(T_SEATS, (a, c) => seatsAudit(a, c)),
  ],
  notes: () => [
    { id: "insights-alerts", place: "main", provide: alertNotes },
  ],
});
