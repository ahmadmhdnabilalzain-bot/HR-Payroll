import type { EnNamespace } from "../types";

/** What the desk decides in a session and the next pay run carries. */
export const payfx = {
  holdFlag: "Salary on hold",
  holdWhy: "{reason}. Not in the {salaryFile} until it is released.",
  nextTitle: "Agreed for the {month} run",
  nextLede: "Decisions made since the run was prepared. They are paid " +
    "or taken in the {month} run; this month's figures do not change.",
  nextNone: "Nothing yet. A signed-off expense claim, correction, " +
    "bonus, loan or recovered fine shows here.",
  nextPerson: "Person",
  nextWhat: "What",
  nextAmount: "In the run",
  nextNetBefore: "Net pay in {month}, before these",
  nextNetAfter: "Net pay in {month}, with these",
  nextPaid: "Paid on top",
  nextTaken: "Taken from pay",
  nextDeferred: "The deduction limits allow only part of it now. Waiting " +
    "for a later month:",
  nextNotPaid: "Not paid in the {month} run: left before it. Settle it " +
    "with the final settlement.",
  nextSlipTitle: "Next run, so far",
  thisTitle: "Kept in the {month} run by the cut-off day",
  thisLede: "Made on or before the cut-off day while the {month} " +
    "payroll is not closed. The {month} run is worked out again with " +
    "these before it closes.",
  nextSlipNet: "Net pay in {month}",
  nextSlipOpen: "Open the pay run",
  journalTitle: "Agreed for the {month} run",
  journalLede: "Debits and credits of the decisions above, a view for " +
    "the finance team. Not an accounting entry.",
  journalBalanced: "Debits and credits balance, exactly",
  taskSign: "Sign off: {what} for {name}",
  taskSignDetail: "Waiting for your decision · sent {date}",
  noteSign: "{what} for {name} waits for your sign-off",
  kindLoan: "Loan",
  kindAdvance: "Salary advance",
  kindCorrection: "Pay correction",
  kindBonus: "Bonus run",
  kindRevision: "Salary revision",
  kindSettlement: "Final settlement",
  bonusSend: "Send for sign-off",
  bonusSignOff: "Sign off",
  bonusDecline: "Decline",
  bonusWaitingFor: "Waiting for {name}",
} satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { payfx: typeof payfx }
}
