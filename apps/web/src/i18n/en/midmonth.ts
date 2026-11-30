import type { EnNamespace } from "../types";

/** Mid-month salary change: the policy, the changes, the sign-off. */
export const midmonth = {
  title: "Mid-month salary change",
  lede: "A new salary that starts inside the pay month. By this " +
    "company's policy it is a flag, or the month is split by days " +
    "between the old and the new pay.",
  policyLegend: "A change dated inside the run month",
  flag: "Flag only",
  flagDoes: "HR sees the change listed here. No pay figure reads it. " +
    "This is the default.",
  prorate: "Pro-rate by days",
  prorateDoes: "Once the General manager signs it off, the payslip of " +
    "that month is worked out again: the days before the date at the " +
    "old basic and allowances, the days from the date at the new.",
  save: "Save policy",
  saved: "Mid-month salary change policy saved",
  noVersion: "No version saved yet: a change is a flag only.",
  version: "Version {n}, saved {on}",
  listTitle: "Salary changes inside {month}",
  listNone: "No salary change is dated inside this month.",
  from: "From {on}",
  oldRate: "Old rate a month",
  newRate: "New rate a month",
  days: "Days at the old and the new rate",
  daysAt: "{old} and {new}",
  prorated: "Pro-rated basic and allowances",
  netChange: "Change in net pay",
  waiting: "Waiting for the General manager to sign off.",
  signedBy: "Signed off by {who}, {on}.",
  flagOnly: "Flag only: no pay effect",
  ifProrated: "Change in net pay if pro-rated:",
  signOff: "Sign off",
  signed: "Salary change signed off",
  enterTitle: "Enter a salary change",
  person: "Person",
  choose: "Choose a person",
  now: "Pay now, basic plus allowances:",
  newBasic: "New monthly basic, in dirhams",
  newAllowances: "New allowances a month, added, in dirhams",
  effective: "Effective date",
  reason: "Reason",
  enter: "Enter the change",
  entered: "Salary change entered, waiting for sign-off",
  errPerson: "Choose the person.",
  errBasic: "Enter the new monthly basic in dirhams, for example 9500.",
  errAllowance: "Enter the new allowances in dirhams, 0 if none.",
  errDate: "Choose a date from {from} to {to}.",
  errSame: "That is the pay the person has already.",
  errTwice: "This person already has a change dated in this month.",
  outside: "Only HR and the General manager read this page.",
  readOnly: "The General manager signs off; HR enters changes and sets " +
    "the policy.",
} satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { midmonth: typeof midmonth }
}
