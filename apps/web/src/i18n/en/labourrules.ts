/**
 * Labour rules: hire reminders, leavers, notice with leave and the
 * statutory reference. Every rule is worded "as we read it" with its
 * source. A reminder is the company's own, never a filing; a figure
 * the sources do not confirm is "Not computed", with the reason.
 */
export const labourrules = {
  navHire: "Hire reminders",
  navExit: "Leavers",
  navNotice: "Notice and leave",
  navRef: "Statutory reference",
  navLabel: "Labour rules",
  explain: "Explain",
  exOwn: "Worked out from the company's own records and the labour " +
    "rules pack, as we read it. A reminder is the company's own: " +
    "nothing is filed or sent to any authority.",
  exRules: "Rules used",
  exRuleId: "Rule id",
  exValue: "Value",
  exStatus: "Status",
  exSource: "Source",
  exNoRules: "No rule value is used for this figure.",
  openSource: "Open the source",
  asRead: "As we read it",
  notComputed: "Not computed",
  reasonIs: "Reason: {why}",
  stOfficial: "Official text",
  stSecondary: "Second source",
  stConvention: "Convention",
  stHypothetical: "Hypothetical",
  stUnsourced: "No source",
  bookTask: "Book as a task",
  bookedTask: "Booked as a task",
  openTasks: "Open My tasks",
  booked: "Booked as a task for HR.",
  reminderLabel: "A reminder set by the company, not a filing",
  none: "None",
  // Hire reminders.
  hireTitle: "Hire reminders",
  hireLede: "Dates the company may want to remember for people who " +
    "joined lately or whose work permit ends soon. Each one is a " +
    "reminder set by the company, not a filing: nothing is sent to " +
    "any authority.",
  hireNone: "No one joined in the last 90 days and no work permit " +
    "ends in the next 150 days.",
  hireListLabel: "Reminders",
  colDate: "Reminder date",
  kindApply: "Work permit application",
  kindRenew: "Work permit renewal window",
  kindTransfer: "Work permit after a transfer",
  txApply: "As we read it, the work permit application is due within " +
    "{days} days of entry or change of status.",
  txRenew: "As we read it, the work permit may be renewed from {days} " +
    "days before it ends on {end}.",
  txTransfer: "As we read it, the application for a new work permit " +
    "is due within {days} days of the cancellation of the previous one.",
  srcLabel: "Source",
  datePassed: "The date has passed",
  dateAhead: "Ahead",
  exHireTitle: "How this date is worked out",
  exHire1: "The date is the entry or change of status date, or the " +
    "permit's end date on file, moved by the number of days in the rule.",
  exHire2: "The day counts are those of the MOHRE service pages, as we " +
    "read them. They are a service condition, not a statute article.",
  // The entry date (the 60-day rule runs from entry or change of status).
  entryLabel: "Entry date (into the country, or change of status)",
  entrySave: "Save entry date",
  entryClear: "Use the joining date again",
  entryStandIn: "Joining date used until the entry date is entered " +
    "({date}).",
  entryEntered: "Counted from the entry date HR entered: {date}.",
  entryBad: "Enter a real date that is not after today.",
  toastEntry: "Entry date saved. The reminder date is worked out again.",
  toastEntryCleared: "Back to the joining date for this reminder.",
  noticePack: "No rule pack for dates before 2022-02-02: nothing is " +
    "computed for this date.",
  ncTitle: "Not computed",
  ncLede: "These steps have no confirmed number of days in the " +
    "sources we read, so no date is shown.",
  taskHireTitle: "Reminder: {what}: {name}",
  taskHireNote: "A reminder set by the company, not a filing. Date: " +
    "{date}. As we read it, {what} (source: {source}). Close the task " +
    "when it is done.",
  // Leavers.
  exitTitle: "Leavers",
  exitLede: "People whose employment has ended or is ending, with the " +
    "date the final dues are due as we read it. The visa grace is " +
    "information only. Nothing is cancelled or filed from here.",
  exitNone: "No one has left and no resignation is on record.",
  exitListLabel: "Leavers",
  icpLabel: "Residence category (ICP)",
  icpLong: "Long-term residence",
  icpSkilled: "Skilled worker or property owner",
  icpGuarantor: "Guarantor or host",
  icpOther: "Other",
  srcLeft: "Left the company",
  srcRequest: "Resignation on record",
  endsOn: "Employment ends on {date}",
  duesLine: "As we read it, all dues are due within {n} days of the " +
    "end date (DL 33 Art 53): by {date}.",
  graceLine: "Visa grace after the residence is cancelled: {days} days, " +
    "then a daily fine of {fine} (ICP, information only).",
  cancelLine: "Cancel the work permit within N days: Not computed. " +
    "Reason: {why}",
  cancelAsap: "The sources say to cancel the permit when employment " +
    "ends. Nothing has been cancelled or filed from here.",
  exExitTitle: "How these dates are worked out",
  exExit1: "The dues date is the end date plus the days of the " +
    "settlement rule (DL 33 Art 53).",
  exExit2: "The visa grace and the daily fine are the worker's own " +
    "position with the ICP. They are information, not a deadline of " +
    "the company.",
  taskExitTitle: "Reminder: end of employment, cancel the permit and " +
    "pay dues: {name}",
  taskExitNote: "A reminder set by the company, not a filing. " +
    "Employment ends on {end}. As we read it, dues are due by {date} " +
    "(DL 33 Art 53). Cancel the work permit when employment ends. " +
    "Nothing has been filed from here.",
  // Notice and leave.
  noticeTitle: "Notice and leave",
  noticeLede: "When notice is given during leave, when the notice " +
    "period starts and the last working day that follows, as we read " +
    "Article 35.",
  fldPerson: "Person",
  fldNoticeOn: "Notice given on",
  fldLeave: "Leave on that date",
  leaveNone: "No leave",
  leaveOpt: "{type}: {from} to {to}",
  leaveWaiting: "waiting for a decision",
  leaveBooked: "booked",
  noLeave: "No leave on record covers this date.",
  fldAgreed: "Both sides agreed another start date",
  fldAgreedOn: "Agreed start date",
  resHead: "Result",
  basisDay: "Notice starts the day after it is given.",
  basisReturn: "Notice starts the day after the scheduled return from " +
    "leave ({date}).",
  basisAgreed: "Notice starts on the date both sides agreed.",
  resStart: "Notice starts",
  resDays: "Notice days (contract)",
  resLast: "Last working day",
  resNoLeave: "Last working day without the leave",
  resDue: "Final dues due by",
  agreedBad: "The agreed start must be a date after the notice date.",
  art35: "As we read it, if notice is given while the worker is on " +
    "leave, the notice period starts the day after the scheduled " +
    "return, unless both sides agree otherwise (DL 33 Art 35). The " +
    "text says \"leave\" and does not list leave types.",
  exNoticeTitle: "How the start and the last day are worked out",
  exNotice1: "Without leave, notice starts the day after it is given " +
    "and the last working day is the notice date plus the contract's " +
    "notice days, as the resignation screen counts it.",
  exNotice2: "With leave, notice starts the day after the scheduled " +
    "return, and the last working day is that start plus the notice " +
    "days, minus the first day.",
  exNotice3: "The scheduled return is taken as the day after the last " +
    "day of the leave on record.",
  // Statutory reference.
  refTitle: "Statutory reference",
  refLede: "Figures and steps from the official texts we read, each " +
    "with its source. Where no confirmed figure exists the page says " +
    "Not computed and gives the reason.",
  iloeTitle: "ILOE subscription",
  fldBasic: "Monthly basic salary, AED",
  iloeNeed: "Type a monthly basic salary to see the amount in the notice.",
  iloeHidden: "Amounts are hidden. Show amounts to type a salary.",
  iloeBad: "Enter an amount above zero.",
  iloeCat: "Category {c}, as of the 2023 MOHRE notice",
  iloeMonthly: "Monthly amount in the notice, plus VAT",
  iloeYearly: "Yearly amount in the notice, plus VAT",
  iloeBenefit: "Largest monthly benefit in the notice",
  iloeFine: "Fine in the notice for not subscribing",
  iloeWindow: "Subscribe within {n} months of a work permit received " +
    "after 1 October 2023 (the 2023 MOHRE notice).",
  iloeDuty: "Employer duty to subscribe or pay: Not computed. " +
    "Reason: {why}",
  iloeNoDeduction: "Not a payslip deduction here. Who must pay is not " +
    "confirmed.",
  fldPermitOn: "Work permit received on",
  iloeBy: "Subscribe by {date}",
  iloeByNo: "Subscribe by: Not computed. Reason: {why}",
  whyIloeEarlier: "the notice covers permits received after 1 " +
    "October 2023; the original deadline for earlier workers ended in " +
    "October 2023",
  exIloeTitle: "How the ILOE figures are read",
  exIloe1: "Category A is a basic salary at or below the limit in the " +
    "notice, Category B is above it.",
  exIloe2: "The amounts are the notice's own, plus VAT. No VAT and no " +
    "deduction is computed here.",
  wpsTitle: "Wage Protection System: 85% paid test",
  wpsLede: "Compares the amount transferred with the total wages due, " +
    "as we read Resolution 340/2026 Art 2. Filled from the current " +
    "pay run; change an amount to try another.",
  wpsOutside: "This company's salary route is set as outside the Wage " +
    "Protection System in Setup. The test below is for reference only.",
  wpsLoading: "Reading the pay run.",
  wpsDue: "Wages due (net pay of this run), AED",
  wpsPaid: "Transferred (the {salaryFile}), AED",
  wpsHeld: "Held out of the file",
  wpsDate: "Wage due date",
  wpsHiddenInput: "Amounts are hidden.",
  wpsBad: "Enter amounts above zero.",
  wpsPct: "Paid share",
  wpsReach: "Reaches 85%",
  wpsYes: "Yes, as we read it",
  wpsNo: "No, as we read it",
  wpsBefore: "Not in force on that date",
  wpsMin: "Least amount that reaches 85%",
  wpsShort: "Short of 85% by",
  wpsNote: "A test of the numbers only. It does not say that any " +
    "payment was made or filed, and a worker's right to " +
    "claim an amount due remains.",
  exWpsTitle: "How the paid share is worked out",
  exWps1: "The paid share is the amount transferred over the wages " +
    "due, in percent.",
  exWps2: "The least amount is 85% of the wages due, rounded up to " +
    "the fils.",
  exWps3: "For one worker, 85% counts only where the difference is " +
    "from deductions the resolution allows (Art 2(2)).",
  annexTitle: "What follows if wages are late (Annex 1, as we read it)",
  annexLine: "Day {n} after the due date, {date}: {step}",
  step1: "monitoring",
  step2: "notices to the establishment",
  step5: "new work permits suspended",
  step11: "administrative fine under Cabinet Resolution 21/2020 " +
    "(amount not in the resolution); reclassification to the Third " +
    "Category in the event of a repeated violation within six months",
  step16: "automatic labour dispute, for establishments with 25 or " +
    "more workers",
  step21: "executive instrument (fewer than 50 workers) or collective " +
    "dispute (50 or more); attachment and travel ban; Public " +
    "Prosecution referral for 50 or more on a repeat within two months",
  exAnnexTitle: "How the dates are worked out",
  exAnnex1: "Each date is the due date plus the day number Annex 1 " +
    "lists. No amount is computed.",
  weTitle: "What we do not compute",
  weLede: "No number is shown for these, because the sources we read " +
    "do not confirm one.",
  gccTitle: "GCC nationals",
  gccText: "GCC nationals are covered by their home-country scheme " +
    "via GPSSA; the employer pays contributions there. Any " +
    "end-of-service gratuity applies only to service before " +
    "registration. No amount is computed here.",
  gccAmount: "Gratuity amount: Not computed. Reason: {why}",
  emiTitle: "Emiratisation items not confirmed",
  otherTitle: "Other steps without a confirmed figure",
  ncHirePermitAfterOfferDays: "Work permit after the offer",
  ncHireMedicalTestDays: "Medical fitness test of a new hire",
  ncHireEmiratesIdDays: "Emirates ID application of a new hire",
  ncHireWpsSetupDays: "Wage Protection System set-up",
  ncCancelWithinDays: "Days to cancel the permit after employment ends",
  ncEmiLargeSecondHalfCheckDate: "Second-half check date, 50 or more " +
    "staff",
  ncEmiMidCheckDate: "Check date for 20 to 49 staff",
  ncEmiMidContribution2026: "2026 amount for 20 to 49 staff",
  ncEmiLargeBaseRate2026H1: "Base rate of the first half of 2026",
  ncEmiHalfYearShortfallCharge: "Charge for a first-half shortfall",
  ncRetentionApplicantMonths: "Retention period of applicant data",
  ncIloeEmployerDuty: "Employer duty for the ILOE subscription",
  ncGccGratuityAmount: "Gratuity amount of a GCC national",
  whyHirePermitAfterOfferDays: "no official day count was found for " +
    "issuing the work permit after the offer",
  whyHireMedicalTestDays: "no official day count was found for the " +
    "medical fitness test of a new hire",
  whyHireEmiratesIdDays: "no official day count was found for the " +
    "Emirates ID application of a new hire",
  whyHireWpsSetupDays: "no official day count was found for setting " +
    "up or registering in the Wage Protection System",
  whyCancelWithinDays: "no official text gives a number of days " +
    "within which the employer must cancel the permit; it only says " +
    "to cancel when the employment ends",
  whyEmiLargeSecondHalfCheckDate: "no official page opened names 31 " +
    "December as the second-half check date",
  whyEmiMidCheckDate: "no official page opened names a check date for " +
    "20 to 49 staff",
  whyEmiMidContribution2026: "no 2026 amount is stated for the 20 to " +
    "49 band",
  whyEmiLargeBaseRate2026H1: "the official text gives a growth step, " +
    "not the base rate of the first half",
  whyEmiHalfYearShortfallCharge: "the pages do not say how a " +
    "first-half shortfall is charged beyond the start date of 1 July " +
    "2026",
  whyRetentionApplicantMonths: "UAE law sets no retention period for " +
    "applicant data; the client sets its own (PDPL Art 5(7))",
  whyIloeEmployerDuty: "no official text read places the ILOE " +
    "subscription duty on the employer; the insured worker subscribes",
  whyGccGratuityAmount: "no formula: the date a person entered the " +
    "extension system and the earlier-service rules are not given",
};

declare module "../types" {
  interface EnCatalogParts { labourrules: typeof labourrules }
}
