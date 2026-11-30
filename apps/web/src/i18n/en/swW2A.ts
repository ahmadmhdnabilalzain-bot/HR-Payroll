/** Arabic sweep: wave-2 people-intel texts (swW2A). */
export const swW2A = {
  alumniStateMatches: { one: "{count} match", other: "{count} matches" },
  alumniStateListed: "{n} listed",
  alumniEmptyTitle: "No open role matches anyone on the list",
  alumniEmptyWhy: "A match shows here when a role opens that fits.",
  concernsStateNew: "{n} new",
  concernsStateOpen: "{n} open",
  concernsStateAllClosed: "All closed",
  concernsEmptyTitle: "No cases",
  concernsEmptyWhy: "A case shows here once someone raises a concern.",
  decisionsStateOverdue: "{n} overdue",
  stateUpToDate: "Up to date",
  esgStateNotAssured: "Not assured",
  exitStateStepsOpen: "{n} steps open",
  exitEmptyTitle: "No endings in hand",
  exitEmptyWhy: "Plan an ending below to see its steps.",
  knowStateEntries: { one: "{count} entry", other: "{count} entries" },
  knowEmptyTitle: "Nothing is kept yet",
  knowEmptyWhy: "Entries appear here when a leaver writes theirs.",
  knowNoMatchTitle: "Nothing matches",
  pulseStateNone: "No answers yet",
  pulseStateAnswers: { one: "{count} answer", other: "{count} answers" },
  reportStateOpen: "Open",
  reportSub: "You can also check one you raised",
  reportYourConcern: "Your concern",
  reportSendConcern: "Send concern",
  retentionNothing: "Nothing to raise",
  retentionStateLook: "{n} to look at",
  roomStateLinks: "{n} links in use",
  roomEmptyOpened: "Nothing opened yet",
  roomEmptyLinks: "No links yet",
  settingsStateOn: "{n} of {total} on",
  surveyStateAnswers: { one: "{count} answer", other: "{count} answers" },
} as const;

declare module "../types" {
  interface EnCatalogParts { swW2A: typeof swW2A }
}
