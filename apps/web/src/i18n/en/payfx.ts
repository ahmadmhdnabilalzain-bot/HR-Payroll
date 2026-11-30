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
  noticeHeld: "Held salary",
  noticeFine: "Traffic fine",
  noticeBonus: "Bonus run",
  noticeCommission: "Commission",
  noticeTask: "{what}: {name}",
  noticeNote: "{what} for {name}: a note is waiting for you",
  noticeSend: "Tell someone",
  noticeTitle: "Tell someone about this",
  noticeTo: "Send to",
  noticeChoose: "Choose a person",
  noticeNoteLabel: "Note",
  noticeNoteHelp: "Say what you need from them. It goes in their bell " +
    "and To-do with this pay line.",
  noticeSubmit: "Send",
  noticeNeedPerson: "Choose who to send this to.",
  noticeNeedNote: "Write a note.",
  noticeSent: "Sent to {name}. It is in their bell and To-do.",
  noticeUndo: "Take back",
  noticeListTitle: "Pay lines sent to people",
  noticeListNone: "Nothing sent yet. Choose Tell someone on a held " +
    "salary, a fine, a bonus run or a commission statement.",
  noticeFrom: "From {name}, {date}",
  noticeOpen: "Open",
  gmTitle: "For the General manager",
  gmLede: "Pay requests and pay lines that wait for the General manager: " +
    "requests to sign off, bonus runs, and notes sent from the pay desk.",
  gmRequests: "Waiting for a decision",
  gmRequestsNone: "No pay request waits for a decision.",
  gmNotices: "Notes sent to the General manager",
  gmNoticesNone: "No note has been sent.",
  gmGuideTitle: "This list fills when a pay request is sent for a decision",
  gmGuideWhy: "Pay requests and notes for the General manager gather " +
    "here. Nothing is waiting for them at the moment.",
  gmGuide1: "The pay desk raises a request, such as a correction, a " +
    "revision or a bonus run.",
  gmGuide2: "The request is sent to the General manager for a decision.",
  gmGuide3: "It shows here until it is decided, with any note sent " +
    "alongside it.",
  gmGuideWay: "Back to the pay run",
  gmNavTitle: "General manager list",
  settleHold: "Pay on hold",
  settleHoldNote: "{reason}. Held by {who}, {date}. Nothing is paid " +
    "until the hold is released.",
  settleFxHead: "Claims, loans and fines",
  settleFxNet: "Settlement after claims, loans and fines",
  settleFxOwed: "Still owed beyond the settlement, not recovered here:",
} satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { payfx: typeof payfx }
}
