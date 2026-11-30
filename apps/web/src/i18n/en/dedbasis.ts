import type { EnNamespace } from "../types";

/** Deduction basis: what a deduction is taken from. */
export const dedbasis = {
  title: "Deduction basis",
  lede: "What each kind of deduction is taken from: the basic salary, " +
    "the gross pay or the net pay before that deduction. Until this " +
    "company's policy says otherwise, a deduction stays the fixed sum " +
    "asked.",
  typeFine: "Fines and penalties",
  typeLoan: "Loan instalments",
  typeAdvance: "Salary advances",
  typeCorrection: "Corrections and recoveries",
  typeOther: "Other deductions",
  current: "Current: a fixed sum as asked; the Article 25 limit reads " +
    "the earned wage",
  basisLabel: "Taken from",
  optCurrent: "Current: a fixed sum as asked",
  optBasic: "Basic salary",
  optGross: "Gross pay",
  optNet: "Net pay before this deduction",
  percentLabel: "Percentage of it",
  percentHelp: "A share of the basis, 0 to 100. The payroll engine " +
    "still applies the Article 25 limits.",
  save: "Save policy",
  saved: "Deduction basis saved",
  noVersion: "No version saved yet: every deduction keeps its current " +
    "basis.",
  version: "Version {n}, saved {on}",
  draftNote: "These figures show what the policy above would take if " +
    "you save it.",
  listTitle: "Deductions in the {month} run",
  listNone: "No deduction of this kind is in the run.",
  nobody: "No one has this kind of deduction in the {month} run.",
  colPerson: "Person",
  colType: "Kind",
  colToday: "Today",
  colUnder: "Under the policy",
  colChange: "Change in net pay",
  takenFrom: "Taken from: {basis}",
  keepsCurrent: "Stays as it is",
  deferred: "Above the Article 25 limit, waits for a later month:",
  sumBefore: "Net pay of these people, today",
  sumAfter: "Net pay of these people, under the policy",
  basisBasic: "basic",
  basisGross: "gross",
  basisNet: "net",
  outside: "Only HR and the General manager read this page.",
  readOnly: "The General manager reads this page; HR changes the policy.",
} satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { dedbasis: typeof dedbasis }
}
