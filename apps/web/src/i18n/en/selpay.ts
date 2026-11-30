import type { EnNamespace } from "../types";

/** Selective payments: pay some of a net now, the rest later. */
export const selpay = {
  title: "Selective payments",
  lede: "Pay part of a person's net now and hold the rest until you " +
    "release it. The payment file pays only the part now. A salary hold " +
    "still keeps a whole salary back.",
  outside: "Selective payments are for HR and the General manager.",
  readOnly: "You can read this page. HR sets and releases the payments.",
  signLegend: "Who signs off a split",
  signOne: "One person",
  signOneDoes: "HR sets a split and it applies at once. This is the " +
    "default.",
  signTwo: "Two people",
  signTwoDoes: "HR sets a split and the General manager signs it off " +
    "before the file pays only the part now.",
  saveSetting: "Save setting",
  settingSaved: "Setting saved",
  noVersion: "No version saved yet: one person sets a split.",
  version: "Version {n}, saved {on}",
  sumFile: "The payment file pays",
  sumHeld: "Held for later",
  sumCarried: "Carried into the next run",
  sumWaiting: "Waiting for a second sign-off",
  addTitle: "Split a person's pay",
  person: "Person",
  choose: "Choose a person",
  byAmount: "An amount now",
  byPercent: "A percent now",
  amountNow: "Pay now, in AED",
  percentNow: "Pay now, percent of the net",
  reason: "Why (kept in the audit trail)",
  netIs: "Net pay",
  badAmount: "Enter an amount above zero and below the net. To keep all " +
    "of it back, use a salary hold. To pay all of it, do not split.",
  badPercent: "Enter a percent above 0 and below 100.",
  setSplit: "Set the split",
  splitSet: "Split set for {name}",
  splitWaiting: "Split set for {name}: waiting for a second sign-off",
  none: "No pay is split. Choose a person above to pay part now.",
  noOne: "Everyone in the file is split, held, or has no account yet.",
  noAccount: "A person with no account number, or on a salary hold, stays " +
    "held out whole, as before.",
  listTitle: "Split payments in the {month} run",
  colPerson: "Person",
  colNet: "Net",
  colNow: "Paid now",
  colLater: "Held for later",
  colSet: "Set by",
  stActive: "Held for later",
  stWaiting: "Waiting for sign-off",
  stReleased: "Carried into the next run",
  stNoFit: "No longer fits the net: not applied",
  setBy: "{who}, {on}",
  signedBy: "Signed off by {who}, {on}",
  releasedBy: "Released by {who}, {on}",
  why: "Why: {reason}",
  signOff: "Sign off",
  release: "Release",
  undo: "Take back",
  undoRelease: "Take back the release",
  signedOff: "Signed off: {name}",
  released: "Released: {name}'s remainder joins the next run's file",
  taken: "Taken back: {name} is paid in full",
  releaseTaken: "Release taken back for {name}",
  carryNote: "Released amounts join the next run's payment file as a " +
    "carried amount, on top of the usual pay. This page lists them.",
  carryTitle: "Carried into the next run",
  carryNone: "Nothing is carried yet.",
  slipLine: "Paid now / Held for later",
  slipNow: "Paid now",
  slipLater: "Held for later",
  slipCarried: "Carried into the next run",
  runNote: "{n} people are paid in part this month. Held for later:",
  runOpen: "Open selective payments",
  fileNote: "The file pays only the part now for people with a split.",
} satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { selpay: typeof selpay }
}
