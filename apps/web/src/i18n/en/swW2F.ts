/** Arabic sweep: texts of the wave-2 screen rewrites (swW2F). */
export const swW2F = {
  // ---- asks/Catalogue ----
  asksOpenN: "{count} open",
  asksNoneSent: "None sent",
  asksAllSettled: "All settled",
  // ---- auditdiff/AuditChanges ----
  auditEmptyTitle: "Nothing has changed yet",
  auditEmptyWhy:
    "Save a bank account or sign off an increase and it appears here.",
  // ---- desk/agency ----
  agencyLeftInside: "{count} left inside",
  agencyNoPlacements: "No placements",
  agencyWithin: "Within guarantee",
  // ---- desk/asof ----
  asofWordToday: "Today",
  asofWordPast: "Past date",
  asofWordFuture: "Future date",
  // ---- desk/bonus ----
  bonusWaitingN: "{count} waiting",
  bonusNoDrafts: "No drafts",
  bonusNothingWaiting: "Nothing waiting",
  bonusEmptyTitle: "No drafts yet",
  bonusEmptyWhy: "Save one above.",
  // ---- desk/concierge ----
  conciergeReady: "Ready",
  conciergeNoMatch: "No match",
  conciergeFound: "{count} found",
  // ---- desk/courier ----
  courierLateN: "{count} late",
  courierReadyN: "{count} ready",
  courierUpToDate: "Up to date",
  // ---- desk/cover ----
  coverNoOne: "No one away",
  coverAwayN: "{count} away",
  // ---- desk/dates ----
  datesCheck: "Check the dates",
  datesThin: "Thin cover",
  datesFine: "Cover is fine",
  // ---- desk/equity ----
  equityNoPlans: "No plans",
  equityPlansN: {
    one: "{count} plan",
    other: "{count} plans",
  },
  // ---- desk/fuel ----
  fuelFleetOff: "Fleet off",
  fuelLookN: "{count} to look at",
  fuelNothing: "Nothing to look at",
  // ---- desk/landing ----
  landingLateN: "{count} late",
  landingNoStarters: "No new starters",
  landingOnTrack: "On track",
  // ---- desk/paste ----
  pasteWaiting: "Waiting for words",
  pasteNotReady: "Not ready",
  pasteReady: "Ready to send",
  // ---- desk/safety ----
  safetyAll: "All confirmed",
  safetyToRead: "{count} to read",
  // ---- desk/table ----
  tablePeopleN: {
    one: "{count} person",
    other: "{count} people",
  },
  tableReady: "Ready",
  tableNoFilter: "No filter found",
  // ---- desk/trees ----
  treesQuestionsN: {
    one: "{count} question",
    other: "{count} questions",
  },
  treesAsking: "Asking",
  treesAnswered: "Answered",
  // ---- desk/vendors ----
  vendorsBelowN: "{count} below share",
  vendorsAtShare: "At agreed share",
  // ---- desk/week ----
  weekSent: "Sent",
  weekOpenN: "{count} open",
  weekNothingOpen: "Nothing open",
  // ---- messages ----
  msgUnreadN: "{count} unread",
  msgAllRead: "All read",
};

declare module "../types" {
  interface EnCatalogParts { swW2F: typeof swW2F }
}
