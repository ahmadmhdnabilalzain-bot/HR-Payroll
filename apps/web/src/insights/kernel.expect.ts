/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "insights.website", "insights.social", "insights.import",
    "insights.acquisition", "insights.campaigns", "insights.funnel",
    "insights.content", "insights.compare", "insights.saved",
    "insights.schedules", "insights.alerts", "insights.access",
    "insights.privacy",
  ],
  sections: [
    "insights",
  ],
  reducers: [
    "insights-log", "insights-sched", "insights-views", "insights-rules",
    "insights-seats",
  ],
  stateKeys: [
    "insLog", "insNext", "insSched", "insSchedNext", "insViews",
    "insViewsNext", "insRules", "insRulesNext", "insSeats", "insSeatsNext",
  ],
  slices: 5,
};
