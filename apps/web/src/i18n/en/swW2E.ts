/** Wave 2 merge: strings added by the new screens (swW2E). */
export const swW2E = {
  setMethodNeeded: "Method needed",
  setStarting: "Starting values",
  setChanged: "{n} changed",
  setNoneTitle: "No change yet",
  setNoneWhy: "The settings are the starting ones.",
  depStops: {
    one: "{count} stop",
    other: "{count} stops",
  },
  depToRenew: "{n} to renew",
  depUpToDate: "Up to date",
  depNoneTitle: "No dependants are registered",
  depNoneWhy: "Add them to the person's record to see visas and allowances.",
  depNoTermsTitle: "No allowance terms are entered for this person",
  depNoTermsWhy: "The contract's school and air-ticket terms appear here.",
  holdRuleOn: "Rule on",
  latNobody: "Nobody to show",
  latStateNow: "Now {code}",
  latEmptyTitle: "No one to show",
  latEmptyWhy: "People you may see appear here.",
  liabMethodNotChosen: "Method not chosen",
  liabLive: "Live",
  recOpen: "{n} open",
  recNoOpenTitle: "No open finding",
  recNoOpenWhy: "Nothing recurring looks wrong right now.",
  slNothing: "Nothing traded",
  slOver: "Over the limit",
  slDraft: "Draft",
  trNeedRate: "{n} need a rate",
  trToSettle: "{n} to settle",
  trAllSettled: "All settled",
  trNoRate: "No per-diem rate is entered",
  wpsClean: "Clean",
  wpsToFix: "{n} to fix",
  wpsNothingTitle: "Nothing to fix",
  wpsNothingWhy: "The check finds no problem in this copy.",
} as const;

declare module "../types" {
  interface EnCatalogParts { swW2E: typeof swW2E }
}
