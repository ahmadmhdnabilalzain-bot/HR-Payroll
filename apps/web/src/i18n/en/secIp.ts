/** Sign-in network list (Setup, Security). */
export const secIp = {
  title: "Sign-in networks",
  lede: "The server lets people sign in only from the networks on " +
    "this list, once the list is on. Each range is an address and a " +
    "size, for example 10.20.0.0/24.",
  back: "Back to Setup",
  switchLabel: "Only allow sign-in from these networks",
  switchOn: "On",
  switchOff: "Off",
  switchNote: "Off by default. When it is on, the list is enforced by " +
    "the server, which checks every sign-in. This page only edits the " +
    "list.",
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
  testIn: "Demo check only: {address} is in {name}. The server makes the " +
    "live decision.",
  testOut: "Demo check only: {address} is not on the list. The server " +
    "makes the live decision.",
  testOff: "The list is off. The server would let every address sign in.",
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
  demoNote: "A demo sign-in from {address} is checked against the saved " +
    "list here only. The server makes the live decision.",
  allowedNow: "Demo check only: the server would let this address in.",
  refused: "Demo check only: the server would refuse sign-in from this " +
    "address, because it is not on the list IT has set.",
  featureStatus: "Sign-in networks are {state} in Setup > Feature switches.",
  featureHelp: "Only HR and the General manager can turn the page on " +
    "or off there. The list below is kept either way.",
  featureLink: "Open Feature switches",
} as const;

declare module "../types" {
  interface EnCatalogParts { secIp: typeof secIp }
}
