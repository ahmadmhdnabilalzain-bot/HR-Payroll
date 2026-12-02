import type { EnNamespace } from "../types";

/** Red flags, pay settings and the employee's note on a short day. */
export const flags = {
  wStop: "Stop",
  wNoAccount: "No payment account",
  wInvalidAccount: "Payment account not valid",
  wUnjustified: "Unjustified absence",
  wBelow: { one: "Below standard hours: {count} day",
    other: "Below standard hours: {count} days" },
  polHold: "Hold",
  polHoldDoes: "The person is held out of the {salaryFile} until the " +
    "payment account is fixed. Nothing is paid to them in it.",
  polManual: "Pay manually",
  polManualDoes: "The person is left out of the {salaryFile} and the " +
    "company pays them by hand; HR records that it was done.",
  polNext: "Pay next month",
  polNextDoes: "The person is left out of the {salaryFile} this month " +
    "and paid together with next month's salary.",
  polNote: "Only Hold is applied in full. The other two change the " +
    "wording of the pay run in this demo; the {salaryFile} stays the same.",
  outside: "You cannot open this page.",
  setTitle: "Pay settings",
  setLede: "Two choices for this company, kept as versions. Nothing " +
    "already worked out in October changes.",
  noEdits: "A worked-out pay figure is never typed over. To pay an " +
    "amount the company covers, add a payment for next month with a " +
    "category and a reason.",
  accountPolicy: "A person with no usable payment account",
  accountPolicyLede: "The person is always shown as a stop item until " +
    "the account is fixed. This setting says what the pay run does " +
    "with them meanwhile.",
  payTitle: "What changes pay",
  payUnjust: "Count an unjustified absence as unpaid",
  payUnjustHelp: "Off by default. An unjustified absence is a red flag " +
    "for HR and costs no pay until this company's policy says so. " +
    "Extra hours, a half day and hours below the standard are flags " +
    "only: no pay figure reads them. A person with no payment account " +
    "is always held out of the {salaryFile}.",
  cutoffLabel: "Cut-off day for entries that affect pay",
  cutoffNone: "None: after the pay is worked out",
  cutoffHelp: "A claim, correction, loan, fine, bonus or reimbursement " +
    "made on or before this day of the month goes into this month's " +
    "payroll while it is not closed. After it, or with none set, once " +
    "the pay is worked out, it goes into next month's. The planned " +
    "dates on the Pay calendar are separate.",
  nowThis: "Today an entry goes into {month}'s payroll.",
  nowNext: "Today an entry goes into {month}'s payroll.",
  save: "Save settings",
  saved: "Pay settings saved as a new version.",
  noVersion: "No version saved yet. The defaults apply: hold, no " +
    "cut-off day, and no pay effect from flags.",
  version: "Version {n}, saved on {on}.",
  attTitle: "Attendance and absence numbers",
  attStd: "Standard working day",
  attBreak: "Break",
  attHalf: "Half day length",
  attHalfMin: "Fewest hours that count as a half day",
  attUnjust: "Days of pay for each unjustified absent day",
  attNote: "Less than the half-day minimum is an absence. Time between " +
    "a half day and the standard day is flagged for HR, never turned " +
    "into a deduction by a guess. Ramadan hours come from the rule " +
    "pack.",
  attChange: "Change these on the Absences page",
  hrDecides: "HR decides whether the day is justified.",
  markedJustified: "Marked justified. The flag is cleared.",
  markedNot: "Marked not justified. It stays flagged.",
  noReason: "No reason has been sent for this day yet.",
  theirWords: "The person wrote:",
  fileSent: "File sent with it: {name}",
  justified: "Justified",
  notJustified: "Not justified",
  notJustifiedTitle: "Mark this day not justified",
  notJustifiedSubmit: "Mark not justified",
  policyNote: "Justified clears the flag with no effect on pay. Not " +
    "justified counts as the company's policy says; until a policy is " +
    "set it costs nothing.",
  reasonLabel: "Why were you short on {date}?",
  attach: "Attach a file (optional)",
  sent: "Sent to HR.",
  sendToHr: "Send to HR",
  cancel: "Cancel",
  cardTitle: "Hours below the standard",
  cardLede: "Days when you worked less than the standard day. Tell HR " +
    "what happened and they will answer.",
  belowLine: "{worked} of {standard}",
  writeToHr: "Write to HR about this day",
  waitingHr: "Sent. Waiting for HR",
  hrAnswered: "HR answered. Open",
  panelTitle: "Red flags",
  accountPanel: "People who cannot be paid in the file",
  absentPanel: "Absences nobody justified",
  belowPanel: "Days below the standard hours",
  checkStop: "Stop: {n} without a usable payment account.",
  checkClear: "Everyone paid has a payment account that passes its check.",
  addPayment: "Add a payment for next month",
  addPaymentHelp: "To add an amount the company covers, make an entry " +
    "with a category and a reason. A worked-out figure is never edited.",
  goesNextCalculated: "Goes into {month}'s payroll. {run}'s payroll is " +
    "already worked out.",
  goesNextClosed: "Goes into {month}'s payroll. {run}'s payroll is " +
    "closed.",
  goesNextAfter: "Goes into {month}'s payroll. It came after the " +
    "cut-off day, the {day}.",
  goesThis: "Goes into {month}'s payroll. It came on or before the " +
    "cut-off day, the {day}, and the payroll is not closed.",
  profileFlag: "Open the flags",
  devicesNote: "Office staff's time comes from punches sent by the " +
    "client's own attendance system, connected for each client. This " +
    "list shows what has arrived. Logging attendance in the app " +
    "is for people who work from home.",
} satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { flags: typeof flags }
}
