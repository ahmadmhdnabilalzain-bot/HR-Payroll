import type { EnNamespace } from "../types";

/** Duties kept apart and access review: the read-only findings panel. */
export const controls = {
  lede: "Read only. What each person can do today, checked against " +
    "the pairs of duties one person should not hold, and which " +
    "accounts a review should look at.",
  conflictsTitle: "Conflicts of duties today",
  conflictsNone: "No one holds two duties that should be kept apart.",
  dueTitle: "Accounts due for review",
  dueNone: "No account is due for review.",
  block: "Must be fixed",
  warn: "Needs a written reason",
  open: "Open",
  rulePayRun: "Prepares and signs off a pay run",
  ruleSalaryPay: "Sees salaries and signs off the run",
  ruleAccessPay: "Manages access and signs off the run",
  ruleFileApprove: "Sends the {salaryFile} and signs off the run",
  ruleOther: "Two duties kept apart",
  reasonNever: "Has never signed in",
  reasonStale: "No sign-in for {days} days",
  reasonNotReviewed: "Not yet reviewed this period",
} satisfies EnNamespace;
