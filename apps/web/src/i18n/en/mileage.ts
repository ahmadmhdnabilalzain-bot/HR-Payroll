/** Mileage claims from distance (B6-4). Fictional UAE places and a demo
 * connector; the company's rate per kilometre comes from Setup. */
export const mileage = {
  title: "Mileage claims from distance",
  lede: "Switch this on to let people claim mileage by choosing two " +
    "places. The distance comes from the connector below, and the " +
    "amount is that distance times the company's rate per kilometre.",
  outside: "You cannot open this page.",
  switchLabel: "Mileage claims from distance",
  switchHelp: "Off, the claim form shows no mileage and nothing else " +
    "changes. On, the form offers a mileage claim.",
  rateLabel: "Rate per kilometre (AED)",
  rateHelp: "Whole fils are kept. Each save is a new version.",
  rateWarn: "The rate per kilometre is still unset, so a mileage claim " +
    "would be worth nothing. Set a rate before switching this on.",
  connectorTitle: "Distance connector",
  connectorText: "{label}: a fixed table of {count} fictional places in " +
    "the UAE. Distance is the straight line plus a road factor of 1.2, " +
    "rounded to whole kilometres. It is a demo and uses no map service.",
  save: "Save as a new version",
  saved: "Mileage setting saved",
  badRate: "The rate is not a valid AED amount.",
  versions: "Versions",
  version: "Version {n}, saved {on}: {state}, {rate} per km",
  stateOn: "on",
  stateOff: "off",
  noVersion: "Not saved yet. Mileage claims are off.",
  add: "Mileage claim",
  formTitle: "Mileage claim",
  date: "Date",
  from: "From place",
  to: "To place",
  choosePlace: "Choose a place",
  distance: "Distance (km)",
  distanceHelp: "Worked out by the {label}. To change it, use the " +
    "adjust field below.",
  why: "Why this figure",
  adjust: "Adjust distance (km)",
  adjustHelp: "Leave empty to keep the computed distance.",
  reason: "Reason for the change",
  reasonHelp: "Needed when the distance is changed. The person who " +
    "signs off reads it.",
  total: "Claim total",
  noRateNote: "No rate per kilometre is set, so this claim is worth " +
    "nothing yet.",
  submit: "Send for sign off",
  flagName: "Distance changed by claimant",
  routeFlag: "The flag \"Distance changed by claimant\" is shown to " +
    "each person who signs off.",
  sent: "Sent to {name} to sign off",
  errPlaces: "Choose both places.",
  errSame: "From and to must be different places.",
  errUnknown: "The connector does not know one of these places.",
  errKm: "Enter a whole number of kilometres, from 1 to 5000.",
  errReason: "Give a reason for changing the distance.",
  errRate: "No rate per kilometre is set. Ask HR to set one in Setup.",
  errRoute: "No one is set to sign off this claim.",
  noteLine: "Mileage: {from} to {to}, {km} km",
  noteChanged: "computed {computed} km; changed by claimant: {reason}",
  exTitle: "Mileage distance and amount",
  exSummary: "{from} to {to}: {km} km at the company's rate per km.",
  exPlaces: "Places",
  exConnector: "Distance from",
  exKm: "Distance",
  exRate: "Rate per kilometre",
  exRateFrom: "Company rate, version {n}",
  exRule: "The amount is the distance times the company's rate per " +
    "kilometre, rounded to whole fils.",
  exRuleCite: "Company expense policy: mileage rate, version {n}",
  exStepKm: "{km} km at the rate per km",
  exTotal: "Claim total",
  exAdjusted: "Distance changed by the claimant from {computed} km",
  exNotRoads: "Real roads, tolls and traffic: the demo connector does " +
    "not know them.",
  exNotAdjust: "A changed distance is flagged for whoever signs off.",
  exScope: "Fictional places in the UAE",
} as const;

declare module "../types" {
  interface EnCatalogParts { mileage: typeof mileage }
}
