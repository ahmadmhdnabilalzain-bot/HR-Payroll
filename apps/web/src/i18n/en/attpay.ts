import type { EnNamespace } from "../types";

/** Attendance in pay: the early-leaving and extra-hours policies. */
export const attpay = {
  title: "Attendance in pay",
  lede: "What a short day and extra hours do to pay. Both are flags " +
    "only until this company's policy says otherwise.",
  shortLegend: "A short day: early leaving, hours below the standard",
  shortFlag: "Flag only",
  shortFlagDoes: "HR sees the day flagged and the person can explain " +
    "it. No pay figure reads it. This is the default.",
  shortDeduct: "Deduct the minutes short",
  shortDeductDoes: "Priced at the basic hourly rate and taken in the " +
    "run. The payroll engine applies the Article 25 deduction limits; " +
    "what is above them waits for a later month.",
  grace: "Grace a day, in minutes",
  graceHelp: "Minutes short a day that cost nothing. A company setting.",
  extraLegend: "Extra hours: time above the standard day",
  extraFlag: "Flag only",
  extraFlagDoes: "Shown on the attendance pages. No pay figure reads " +
    "it. This is the default.",
  extraPay: "Pay as overtime",
  extraPayDoes: "Time not already paid as signed-off overtime is " +
    "priced by the payroll engine's overtime rule.",
  save: "Save policy",
  saved: "Attendance in pay saved",
  noVersion: "No version saved yet: both are flags only.",
  version: "Version {n}, saved {on}",
  window: "This run counts attendance from {from} to {to}.",
  windowCut: "Days after {to} count in the next run, by the cut-off " +
    "day.",
  windowNone: "No cut-off day: the run month's calendar days.",
  openSettings: "Pay settings",
  listTitle: "Short and long days in the {month} run",
  listNone: "No day below or above the standard in the counted days.",
  colPerson: "Person",
  colShort: "Short",
  colExtra: "Extra",
  colChange: "Change in net pay",
  flagOnly: "Flag only: no pay effect",
  deferred: "Above the Article 25 limit, waits for a later month:",
  sumBefore: "Net pay of these people, before",
  sumAfter: "Net pay of these people, with attendance",
  runNote: "Attendance in the {month} run, by this company's policy: " +
    "{n} people, change in net pay",
  runOpen: "See the days",
  outside: "Only HR and the General manager read this page.",
  readOnly: "The General manager reads this page; HR changes the policy.",
} satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { attpay: typeof attpay }
}
