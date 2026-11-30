/**
 * The settlement document of the exit flow (24cd). No amount is ever
 * written into a message: figures are drawn by <Money/> or as PDF
 * amount cells, so Hide amounts masks them. "Our reading" lines say
 * which article a line rests on; none says an ending is lawful.
 */
export const exitdoc = {
  tab: "Settlement document",
  title: "Settlement document",
  lede: "HR or PRO issues this after the notice period. It states the " +
    "end-of-service pay, the leave cash-out and every other due. The " +
    "person signs it, then the cancellation step opens.",
  notIssued: "Not issued yet",
  docWaiting: "Waiting for the signature",
  docSigned: "Signed",
  docRefused: "Not signed",
  docStale: "The figures have changed since it was issued",
  staleNote: "The settlement has changed since this was issued. Withdraw " +
    "it and issue a new one so that what is signed matches.",
  noSettlement: "There is no settlement figure for this person yet, so " +
    "no document can be issued.",
  routeTitle: "How employment ends",
  routeLabel: "Route",
  routeHelp: "Gratuity and leave pay are the same on every route. The " +
    "route adds only the lines below it.",
  routeResignation: "Resignation",
  routeNotice: "Ended by the company, with notice",
  routeDutyBreach: "Dismissal for failing basic duties",
  routeProbation: "Ended during probation",
  routeClosure: "Establishment closing",
  routeInsolvency: "Insolvency or economic reasons",
  basisResignation: "Our reading: Art 42(3) and 43 of the Labour Law. " +
    "The person gives written notice and works it.",
  basisNotice: "Our reading: Art 43. Either side may end the contract for " +
    "a legitimate reason with written notice of 30 to 90 days. There is " +
    "no separate article on poor performance.",
  basisDutyBreach: "Our reading: Art 44(4). After a written investigation " +
    "and two written warnings of dismissal. No notice period applies, " +
    "and the gratuity is unchanged.",
  basisProbation: "Our reading: Art 9. During probation the company gives " +
    "14 days of written notice.",
  basisClosure: "Our reading: Art 42(7). The law does not say whether " +
    "notice pay applies when the establishment closes.",
  basisInsolvency: "Our reading: Art 42(8) and Executive Regulation Art " +
    "25. The law does not say whether notice pay applies.",
  noticePeriod: "Notice period (days)",
  noticeServed: "Days of notice served",
  noticeHelp: "The contract holds 30 to 90 days (Art 43). Probation uses " +
    "14. The days served are not entered by hand: they come from the " +
    "notice start, the last working date and the attendance record.",
  noticeFrom: "From the contract, or the company default: {days} days.",
  servedBasis: "Derived from the attendance record: {served} of {period} " +
    "notice days",
  servedDetail: "{elapsed} days from the notice start to the last working " +
    "date: {worked} worked, {leave} on leave, {off} rest days or " +
    "holidays, {absent} absent.",
  servedNoRecord: "{days} working days come before the attendance record " +
    "begins ({from}); no absence is on record for them, so they count as " +
    "served.",
  servedShort: "{days} days short of the notice period. The warning " +
    "allowance for them is worked out below.",
  servedNone: "Not derived: no notice start date or last working date is " +
    "on record for this person, so no warning allowance is worked out.",
  noticeBad: "Check the notice. The period is 30 to 90 days, and a removed " +
    "deduction or an added notice line needs a reason.",
  deductCase: "Take the allowance the person owes from this settlement",
  deductCaseHelp: "On by default. If you turn it off for this case, give " +
    "the reason; it stays on the document.",
  deductClientOff: "The company has this switched off, so nothing is " +
    "taken.",
  deductReason: "Why it is not taken in this case",
  hrNoticeTitle: "Notice pay on closure or insolvency",
  hrNoticeHelp: "The law does not say whether it applies, so the " +
    "document gives no figure. If HR decides to pay some, add the days " +
    "here with the reason. It is worked out from the last wage and the " +
    "wage month, and it is recorded in the audit trail.",
  hrNoticeDays: "Days of notice pay to add",
  hrNoticeReason: "Why HR adds it",
  setTitle: "Company settings for settlement documents",
  setHelp: "These apply to every document. A person's contract notice " +
    "below overrides the notice period for that person.",
  setNotice: "Notice period, days (company default)",
  setNoticeHelp: "Art 43(1) allows {min} to {max} days.",
  setNoticeBad: "The notice period must be 30 to 90 days (Art 43(1)).",
  setDivisor: "Wage month, days",
  setDivisorHelp: "The law gives no divisor for the notice allowance. 30 " +
    "is assumed; the company may set 28 to 31.",
  setDivisorBad: "The wage month must be 28 to 31 days.",
  setDeduct: "Take an allowance the person owes from the settlement",
  setDeductHelp: "The deduction is its own line on the document. HR may " +
    "remove it for one case, with a reason. No view is given on whether " +
    "the law allows it.",
  setSave: "Save the settings",
  setSaved: "Settings saved",
  contractTitle: "This person's contract notice",
  contractDefault: "No notice is set for this person. The company " +
    "default of {days} days applies.",
  contractOwn: "This person's contract holds {days} days.",
  contractLabel: "Notice in the contract, days",
  contractSave: "Save for this person",
  contractSaved: "Contract notice saved",
  contractClear: "Use the company default",
  contractCleared: "The company default applies again",
  hrNotesTitle: "Notes for HR",
  hrNoteDeduction: "Not settled in the sources. Executive Regulation Art " +
    "29(1) lists what may be deducted from end-of-service pay (loans and " +
    "overpayments, pension and insurance contributions, penalties, court " +
    "debts, damage) and does not name a warning allowance. Labour Law " +
    "Art 51(7) and the opening of Art 29(1) speak of amounts due by law " +
    "or by a judgment. Whether the allowance owed under Art 43(3) is " +
    "within those words is for the company's adviser. This document gives " +
    "no view on whether the law allows the deduction.",
  hrNoteClosure: "Art 42(7), 42(8) and Executive Regulation Art 25 do " +
    "not say whether the Art 43 notice allowance applies on closure or " +
    "insolvency. No figure is given. A line added by hand is HR's own " +
    "decision, with its reason, and it is audited.",
  hrNoteGratuity: "Art 51 has no exception for dismissal, Art 39(1)(g) " +
    "keeps the right to the gratuity when a dismissal is a sanction, and " +
    "the Art 44 text has no clause that removes it. The gratuity is " +
    "unchanged.",
  myTitle: "Your settlement document",
  myLede: "Read the lines, then sign with your name. Signing says you " +
    "have read them. It does not say you have been paid.",
  myNone: "No settlement document has been issued for you.",
  myGt: "Your settlement document appears here once HR issues it",
  myGw:
    "It is made when your leaving is recorded, and you read it here before " +
    "you sign.",
  myS1: "HR records your leaving.",
  myS2: "HR issues your settlement document.",
  myS3: "You read the lines and sign with your name.",
  myHonest: "Only you and HR can open this document. Hide amounts masks " +
    "the figures on this page.",
  taskTitle: "Read and sign your settlement document",
  taskText: "HR has issued it. Signing opens the next step of leaving.",
  stepsTitle: "Before this route is used",
  stepsLede: "Our reading of the steps the text names. HR confirms each " +
    "one; the system does not check them.",
  stepWrittenNotice: "Written notice given (Art 43(1))",
  stepLegitimateReason: "A legitimate reason, stated in writing",
  stepNoProtectedReason: "Not for a complaint to the Ministry, a proven " +
    "case against the company, or medical unfitness before leave is used " +
    "(Art 46, 47)",
  stepWrittenInvestigation: "Written investigation held with the person " +
    "(Art 44)",
  stepTwoWarnings: "Two written warnings of dismissal given (Art 44(4))",
  stepReasonedDecision: "Written, reasoned decision handed to the person " +
    "(Art 44)",
  stepWithinProbation: "Still within the probation period (Art 9(1))",
  stepWrittenNotice14: "14 days of written notice given (Art 9(1))",
  stepPermanentClosure: "The establishment is closed permanently (Art " +
    "42(7))",
  stepInsolvencyDecision: "A court judgment or an authority's decision " +
    "(Executive Regulation Art 25)",
  warnings: { one: "{count} warning on record for this person",
    other: "{count} warnings on record for this person" },
  warningsNone: "No warning on record for this person",
  warningsOpen: "Open warnings",
  linesTitle: "What the document states",
  colLine: "Line",
  colBasis: "Basis",
  colAmount: "Amount",
  total: "Total of the lines worked out",
  totalNote: "Lines marked Needs HR decision or Not computed are not in " +
    "the total.",
  stComputed: "Worked out",
  stNeedsHr: "Needs HR decision",
  stNotComputed: "Not computed",
  stNote: "Note",
  lineGratuity: "End-of-service gratuity",
  hintGratuity: "From the service and the last basic salary",
  lineLeave: "Unused annual leave",
  hintLeave: "Paid at basic salary",
  lineDues: "Other dues added by HR",
  lineNoticeWage: "Wage for the notice period",
  hintNoticeWage: "Paid in the normal pay run while the notice is served",
  lineAllowanceDue: "Warning allowance for the notice not served",
  hintAllowanceDue: "The wage for the days not served, paid by the " +
    "company",
  lineAllowanceOwed: "Warning allowance owed by the person",
  hintAllowanceOwed: "The wage for the notice days not worked, owed " +
    "to the company",
  lineAllowanceDeduction: "Warning allowance taken from the settlement",
  hintAllowanceDeduction: "Its own line. The company can switch it off, " +
    "and HR can remove it for one case with a reason",
  lineAllowanceDeductionOff: "Warning allowance not taken from the " +
    "settlement",
  hintAllowanceDeductionOff: "Switched off by the company, or removed by " +
    "HR for this case",
  lineAllowanceRemainder: "Warning allowance still owed",
  hintAllowanceRemainder: "More than the settlement holds, so the rest is " +
    "not taken here",
  lineAllowanceClosureHr: "Notice pay added by HR",
  hintAllowanceClosureHr: "HR's decision; the law is silent. The reason " +
    "is on the line",
  lineAllowanceClosure: "Warning allowance on closure",
  hintAllowanceClosure: "Shown for information only: the text does not " +
    "say it applies",
  lineAllowanceUnknown: "Warning allowance for the notice not served",
  hintAllowanceUnknown: "The contract salary is not on file",
  lineAllowanceNoNotice: "Warning allowance for the notice not served",
  hintAllowanceNoNotice: "No notice start date or last working date is on " +
    "record, so the days served cannot be derived",
  lineGratuityEffect: "Gratuity unchanged by the dismissal",
  hintGratuityEffect: "Art 51 has no exception; nothing in Art 44 takes " +
    "it away",
  lineIloInsurance: "Unemployment insurance",
  hintIloInsurance: "Paid by the insurer, not by the company",
  lineRedundancyPay: "Redundancy or retrenchment pay",
  hintRedundancyPay: "No such payment is named in the law",
  lineSavingsScheme: "Savings Scheme in place of gratuity",
  hintSavingsScheme: "For people enrolled in it; not known here",
  lineDeductions: "Deductions",
  hintDeductions: "Loans, overpayments and court debts, per Executive " +
    "Regulation Art 29",
  lineOtherDues: "Other dues",
  hintOtherDues: "Added by HR on the settlement",
  assumed: "The wage month is taken as {days} days, because the law " +
    "gives no divisor. It is a company setting, and HR confirms it.",
  noWage: "The contract salary is not on file, so the allowance is not " +
    "worked out.",
  issue: "Issue the settlement document",
  issuedToast: "Settlement document issued for {name}",
  withdraw: "Withdraw",
  withdrawnToast: "Settlement document withdrawn",
  undo: "Undo",
  undoneToast: "Last step taken back",
  signTitle: "Sign the settlement document",
  signHelp: "Type your name as it is on your record. Signing confirms " +
    "that you have read the lines. It is not a receipt for payment.",
  typedLabel: "Your name",
  consent: "I have read this document.",
  signBtn: "Sign",
  signedToast: "{name} signed the settlement document",
  nameMismatch: "Type the name exactly as it is on the record: {name}.",
  consentNeeded: "Tick the box to say you have read it.",
  recordTitle: "Record the signed copy",
  recordHelp: "Use this when the person signed a paper copy. It is kept " +
    "with HR's name.",
  recordNote: "Where the copy is kept",
  recordBtn: "Record the signed copy",
  recordedToast: "Signed copy recorded for {name}",
  refuseTitle: "Record that the person did not sign",
  refuseReason: "What the person said",
  refuseBtn: "Record that it was not signed",
  refuseNeeded: "Write what the person said.",
  refusedToast: "Recorded that {name} did not sign",
  signedBy: "Signed by {name}, {date}",
  recordedBy: "Signed copy recorded by {name}, {date}",
  refusedBy: "Not signed. Recorded by {name}, {date}",
  issuedBy: "Issued by {name}, {date}. Reference {ref}",
  onlyHr: "HR or PRO issues the document.",
  cancelLocked: "Locked until the settlement document is signed",
  cancelLockedNone: "Issue the settlement document, and have the person " +
    "sign it, before this step",
  cancelLockedWaiting: "Waiting for the person's signature on the " +
    "settlement document",
  cancelLockedRefused: "The person did not sign the settlement document",
  cancelOpen: "The settlement document is signed. This step is open.",
  pdfTitle: "Settlement document",
  pdfEmployee: "Employee",
  pdfReference: "Document reference",
  pdfRoute: "How employment ends",
  pdfLastDay: "Last working day",
  pdfPayBy: "Pay by",
  pdfNotice: "Notice served, days",
  pdfAck: "By signing, the person confirms that the lines above were " +
    "read. It does not say the money was received.",
  pdfUnsigned: "Not signed yet.",
  pdfBasis: "Basis",
  pdfStatus: "Status",
  pdfTotal: "Total of the lines worked out",
  pdfDraftNote: "Issued from the settlement as it stood on the date " +
    "above.",
} as const;

declare module "../types" {
  interface EnCatalogParts { exitdoc: typeof exitdoc }
}
