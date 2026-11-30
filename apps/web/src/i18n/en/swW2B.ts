/** Arabic sweep: texts from wave-2 screen rewrites (swW2B). */
export const swW2B = {
  // ---- governance/FraudPage ----
  fraudToCheck: "{n} to check",
  fraudAllSettled: "All settled",
  fraudNoneTitle: "Nothing needs checking",
  fraudNoneWhy: "Records that need a look will be listed here.",
  // ---- governance/BinderPage ----
  binderClosed: "Closed",
  binderCaseOpen: "Case open",
  // ---- governance/LatencyPage ----
  latMedianHidden: "Median hidden",
  latMedian: "Median {n} h",
  // ---- governance/LawPage ----
  lawWaitingN: "{n} waiting",
  lawUpToDate: "Up to date",
  lawNoDraftsTitle: "No drafts yet",
  lawNoDraftsWhy: "A suggested change shows here once a note is saved.",
  // ---- governance/RoutingPage ----
  routeNeedPerson: "{n} need a person",
  routeAllRouted: "All routed",
  // ---- governance/SettingsPage ----
  setModulesOn: "{n} of {total} on",
  // ---- governance/StepUpPage ----
  stepOpenN: "{n} open",
  stepNoneOpen: "None open",
  stepNoReqTitle: "No requests yet",
  // ---- ops/CreepPage ----
  crNoPrompts: "No prompts",
  crToLook: "{n} to look at",
  crNoneTitle: "No one is above the threshold",
  crNoneWhy: "Nobody has enough tasks outside their profile.",
  // ---- ops/RampPage ----
  rampNoHires: "No new hires",
  rampHireOne: "{n} new hire",
  rampHireMany: "{n} new hires",
  rampNoneTitle: "No new hires to show",
  rampNoneWhy: "No new hires in the last year are yours to see.",
  // ---- ops/PpePage ----
  ppeNothingTitle: "Nothing issued",
  // ---- ops/RollCallPage ----
  rcOpenN: "{n} open",
  rcNoneOpen: "None open",
  rcNoneTitle: "No roll-call has been started",
  rcNoneWhy: "Start one when everyone needs to say they are safe.",
  ppeExpiredN: "{n} expired",
  ppeExpiringN: "{n} expiring",
  ppeAllInDate: "All in date",
  // ---- ops/OneOnOnePage ----
  ooInTeam: "{n} in your team",
  ooNothingToPrepare: "Nothing to prepare",
  ooDateToSet: "Date to be set",
  // ---- ops/SkillsPage ----
  skConfirmedN: "{n} confirmed",
  skNoHoldersTitle: "No one has confirmed this skill",
  skNoHoldersWhy: "{a} of {b} have not opted in.",
  skNoGigsTitle: "No gigs posted",
  skNoFitTitle: "No one who opted in fits yet",
  // ---- workforce/WhatIf ----
  wiMissingN: "{n} missing",
  wiNothingMissing: "Nothing missing",
} as const;

declare module "../types" {
  interface EnCatalogParts { swW2B: typeof swW2B }
}
