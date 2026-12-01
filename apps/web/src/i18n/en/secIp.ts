/** Sign-in network list (Setup, Security). */
export const secIp = {
  title: "Sign-in networks",
  lede: "Only let people sign in from the networks on this list. " +
    "Each range is an address and a size, for example " +
    "10.20.0.0/24.",
  back: "Back to Setup",
  switchLabel: "Only allow sign-in from these networks",
  switchOn: "On",
  switchOff: "Off",
  switchNote: "Off by default. When it is on, every sign-in is " +
    "checked against the list below.",
  listTitle: "Networks",
  colRange: "Range",
  empty: "No networks yet. Add one before you switch the list on.",
  addTitle: "Add a network",
  rangeLabel: "Range (for example 10.20.0.0/24)",
  nameLabel: "Name (for example Head office)",
  add: "Add network",
  badRange: "Use an address and a size, like 10.20.0.0/24. Bits " +
    "after the size must be zero.",
  badName: "Give the network a name of up to 60 characters.",
  removeNamed: "Remove {name}",
  testTitle: "Test my address",
  testIn: "Your address {address} is in {name}, so you can sign in.",
  testOut: "Your address {address} is not on the list, so you " +
    "cannot sign in from here.",
  testOff: "The list is off, so every address can sign in.",
  lockOut: "Save is blocked. Saving this list would stop your own " +
    "address ({address}) from signing in. Add a network " +
    "that holds it first.",
  needNetwork: "Add at least one network before you switch the list on.",
  save: "Save list",
  discard: "Discard changes",
  changes: "Changes stay in the draft until you save them. Each " +
    "change is written to the audit trail.",
  demoLabel: "Demo",
  demoToggle: "Show a sign-in from outside the list",
  outsideTitle: "Outside the list",
  demoNote: "A sign-in from {address} is checked against the saved list.",
  allowedNow: "This address would be let in.",
  refused: "Sign-in is only allowed from the company's networks. " +
    "This address is not on the list IT has set.",
  featureStatus: "Sign-in networks are {state} in Setup > Feature switches.",
  featureHelp: "Only HR and the General manager can turn the page on " +
    "or off there. The list below is kept either way.",
  featureLink: "Open Feature switches",
} as const;

declare module "../types" {
  interface EnCatalogParts { secIp: typeof secIp }
}
