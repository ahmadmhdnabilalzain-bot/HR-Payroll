/**
 * Walk-fix 6b: the words shown while a form field is still unchosen.
 * Each one is the placeholder of its field and the message beside it
 * when the person tries to send. Grouped by the form that uses them.
 */
export const fixPick = {
  // ---- time/more/Corrections (attendance correction) ----
  corrPerson: "Choose a person",
  corrDay: "Choose the day",
  corrState: "Choose what it should read",
  corrIn: "Choose the clock-in time",
  corrOut: "Choose the clock-out time",
  corrWhy: "Write the reason",
  // ---- me/MyAccess (access or role change) ----
  accessRole: "Choose a role",
  accessWhy: "Write why you need it",
  // ---- time/more/LeaveFor (HR records leave) ----
  recordPerson: "Choose the person",
  recordType: "Choose the leave type",
  recordFrom: "Choose the first day",
  recordTo: "Choose the last day",
  recordReason: "Choose a reason",
  // ---- time/more/Encash (leave encashment) ----
  encashPerson: "Choose a person",
  encashDays: "Write the days to turn into pay",
  // ---- people/requests/Splits (approval split) ----
  splitSecond: "Choose the second approver",
  // ---- people/requests/Travel (travel ticket) ----
  travelWho: "Choose who travels",
  travelDepart: "Choose the leaving day",
  travelBack: "Choose the return day",
  // ---- shifts/ChangeUi (shift change) ----
  shiftPerson: "Choose a person",
  // ---- compoff/Forms (HR work record) ----
  workPerson: "Choose the person",
  workDate: "Choose the day",
  workIn: "Choose the clock-in time",
  workOut: "Choose the clock-out time",
  // ---- pay/Revisions (salary revision) ----
  revPerson: "Choose a person",
  revBasic: "Write the new monthly salary",
  revEffective: "Choose the date it takes effect",
  // ---- pay/variable/Bonus (bonus run scope) ----
  bonScope: "Choose the scope",
  // ---- pay/Loans (HR loan or advance) ----
  loanPerson: "Choose a person",
  loanKind: "Choose the kind",
  loanAmount: "Write the amount",
  loanMonths: "Write the months to repay",
  loanFirst: "Choose the first deduction month",
  // ---- leaveadv/Form (leave advance) ----
  advPick: "Choose your leave or other dates",
  advFrom: "Choose the first day",
  advTo: "Choose the last day",
  advAmount: "Write the amount",
  advMonths: "Write the months to recover it over",
  // ---- partleave/Form (part-day leave) ----
  partDate: "Choose the day",
  partKind: "Choose the part of the day",
  partFrom: "Choose the start time",
  partTo: "Choose the end time",
  // ---- desk/paste (leave by pasted text) ----
  pasteReason: "Choose a reason",
  pasteReasonLabel: "Reason",
  // ---- absence/Person, Justify, Resolve (absence records) ----
  absKind: "Choose the kind of absence",
  absFrom: "Choose the first day",
  absUntil: "Choose the last day",
  absReason: "Write the reason, since it is unauthorised",
  absText: "Write the justification",
  // ---- compoff/Forms (comp-off day request) ----
  compDate: "Choose the day",
  compLength: "Choose the length",
  // ---- home/extra/Cover (manager cover request) ----
  coverPick: "Choose who covers",
  coverConfirmLabel: "Confirm the cover",
  coverConfirm: "Tick to confirm the cover",
  // ---- it/ItAskForm (IT requests) ----
  itModel: "Choose the model",
  itReason: "Choose why you need it",
  itTarget: "Choose the system or folder",
  itRights: "Choose the rights needed",
  itTopic: "Choose what it is about",
} as const;

declare module "../types" {
  interface EnCatalogParts { fixPick: typeof fixPick }
}
