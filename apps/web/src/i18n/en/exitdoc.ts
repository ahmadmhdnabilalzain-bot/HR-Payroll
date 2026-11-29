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
    "and two written warnings of dismissal. No notice period applies.",
  basisProbation: "Our reading: Art 9. During probation the company gives " +
    "14 days of written notice.",
  basisClosure: "Our reading: Art 42(7). The law does not say whether " +
    "notice pay applies when the establishment closes.",
  basisInsolvency: "Our reading: Art 42(8) and Executive Regulation Art " +
    "25. The law does not say whether notice pay applies.",
  noticePeriod: "Notice period (days)",
  noticeServed: "Days of notice served",
  noticeHelp: "The contract holds 30 to 90 days (Art 43). Probation uses " +
    "14.",
  noticeBad: "The notice period is 30 to 90 days, and the days served " +
    "cannot be more than the period.",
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
  hintAllowanceOwed: "Shown for information. It is not taken from the " +
    "settlement here",
  lineAllowanceDeduction: "Taking the allowance from the settlement",
  hintAllowanceDeduction: "The Executive Regulation lists what may be " +
    "deducted; HR decides",
  lineAllowanceClosure: "Warning allowance on closure",
  hintAllowanceClosure: "Shown for information only: the text does not " +
    "say it applies",
  lineAllowanceUnknown: "Warning allowance for the notice not served",
  hintAllowanceUnknown: "The contract salary is not on file",
  lineGratuityEffect: "Effect of the dismissal on the gratuity",
  hintGratuityEffect: "The text does not say the gratuity is lost",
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
  assumed: "The wage month is taken as 30 days, because the law gives no " +
    "divisor. The owner confirms this.",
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
