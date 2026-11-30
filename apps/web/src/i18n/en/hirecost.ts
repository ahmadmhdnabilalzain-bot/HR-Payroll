/**
 * Cost of hire, the Emiratisation plan on a requisition and candidate
 * data retention. Nothing here states a fee, a number from law or that
 * a company meets a rule: every figure is the client's own entry or a
 * projection from its own people, "as we read it".
 */
export const hirecost = {
  navCost: "Cost of hire",
  navReport: "Cost per hire",
  navEmirati: "Emiratisation plan",
  navRetention: "Candidate data retention",
  costTitle: "Cost of hire",
  costLede: "What it cost to find each person, beyond the hiring budget: " +
    "agency fees, adverts, interview time, relocation, visa and permit " +
    "fees, and other costs. You enter every amount.",
  sampleTag: "Sample",
  open: "Open",
  back: "Back to cost of hire",
  noReqs: "There are no requisitions yet.",
  colReq: "Requisition",
  colDept: "Department",
  colTotal: "Cost of hire",
  colHires: "Hires",
  colPerHire: "Per hire",
  colBudget: "First-year budget",
  colShare: "Share of budget",
  colMonth: "Month",
  notComputed: "Not computed",
  whyNoHires: "no one has been marked hired yet",
  whyNoBudget: "no budget for this department",
  hourlyTitle: "Cost of interview time",
  hourlyLede: "The company's own internal hourly cost of an interviewer's " +
    "time. It is your figure, not a number from law.",
  hourlyLabel: "Hourly cost, AED",
  hourlySave: "Save the hourly cost",
  hourlyClear: "Clear it",
  hourlySaved: "Hourly cost saved.",
  hourlyCleared: "Hourly cost cleared.",
  hourlyNone: "Hourly cost not set: interview time cannot be costed yet.",
  hourlyHidden: "Amounts are hidden. Show amounts to type a rate.",
  hourlyBad: "Enter an amount above zero.",
  hourlyNow: "Hourly cost now: {amount}.",
  kindAgency: "Agency fee",
  kindAdvert: "Job-board adverts",
  kindInterview: "Interview time",
  kindRelocation: "Relocation",
  kindVisa: "Visa and permit government fees",
  kindOther: "Other",
  visaHelp: "Enter the government fees you were charged. The product " +
    "holds no fee amounts and does not state what a fee is.",
  reqTitle: "Cost of hire: {title}",
  reqLede: "Every cost of finding the person for this requisition. A " +
    "record is never deleted: void it with a reason and it stays on file.",
  byKindTitle: "By kind",
  totalLabel: "Total for this requisition",
  perHireLabel: "Cost per hire",
  hiresLabel: "People hired on it",
  noHire: "No one has been marked hired for this requisition yet.",
  addTitle: "Add a cost",
  fKind: "Kind of cost",
  fAmount: "Amount, AED",
  fMinutes: "Interview time, minutes",
  fDate: "Date of the cost",
  fHire: "Applies to",
  fHireReq: "The requisition as a whole",
  fNote: "Note (optional)",
  addGo: "Add the cost",
  added: "Cost added.",
  whyKind: "Choose the kind of cost.",
  whyAmount: "Enter an amount above zero.",
  whyMinutes: "Enter the minutes of interview time.",
  whyRate: "Set the hourly cost first, above.",
  whyDate: "Enter the date of the cost.",
  recordsTitle: "Records",
  noRecords: "No costs recorded yet. A new requisition starts empty.",
  recInterview: "{minutes} minutes at {rate} an hour",
  recHire: "For {name}",
  recVoided: "Voided: {reason}",
  voidBtn: "Void",
  voidWhy: "Reason for voiding",
  voidGo: "Void this record",
  voidCancel: "Keep it",
  voidNeed: "Write a reason first.",
  voided: "Record voided. It stays on file.",
  explain: "Explain",
  exTitle: "How this figure is made",
  exTotal: "Total for the requisition: {amount}, from {n} records. " +
    "Voided records are left out.",
  exKind: "{kind}: {amount} from {n} records.",
  exInterview: "Interview time is the minutes you entered, at the hourly " +
    "cost the company set when it was entered.",
  exPerHire: "Cost per hire: {total} divided by {n} hires, rounded to " +
    "the nearest fils. A hire is a candidate marked hired on the " +
    "requisition.",
  exPerHireNone: "Not computed: no one has been marked hired yet, so " +
    "there is nothing to divide by.",
  exOwn: "Every amount is one you entered. No fee is built into the " +
    "product, and the government fees are the ones you typed.",
  exDept: "{dept}: {total} across {n} requisitions.",
  exBudget: "The hiring budget holds {budget} for this department's " +
    "positions in their first year, read from the hiring budget as it is.",
  exShare: "Cost of hire is {pct} of that budget. They are set side by " +
    "side: the budget is pay, cost of hire is the cost of finding people.",
  exMonth: "{month}: {total} of costs dated in the month, and {n} hires " +
    "started in it.",
  repTitle: "Cost per hire report",
  repLede: "Cost of hire by department and by month, beside the hiring " +
    "budget. The budget is read, never changed.",
  repSample: "Show sample figures (not your records)",
  repSampleNote: "Sample figures are fictional and marked. They are " +
    "counted in these tables only while the box is ticked.",
  repDept: "By department",
  repMonth: "By month",
  repNone: "Nothing to show yet: no cost has been recorded.",
  repBudgetNote: "The hiring budget holds the first-year pay of each " +
    "department's positions. Cost of hire is the one-off cost of finding " +
    "the person. They are shown side by side, not subtracted.",
  repTotal: "Total",
  pdfTitle: "Cost per hire",
  pdfFoot: "Amounts are the ones the company entered. Sample figures, " +
    "when shown, are marked and fictional.",
  pdfDone: "The report was downloaded.",
  pdfSampleOn: "Includes sample figures",
  emTitle: "Emiratisation plan on requisitions",
  emLede: "Mark a post as planned for an Emirati and see, from your own " +
    "people and the rules pack, what filling it would do to the count. " +
    "A projection from your numbers, not a finding.",
  emNone: "There are no requisitions yet.",
  emPlanned: "Planned for an Emirati",
  emNotPlanned: "Not marked",
  emBy: "{name}, {date}",
  emMark: "Mark as planned for an Emirati",
  emUnmark: "Take back the plan",
  emReason: "Reason",
  emNeedReason: "Write a reason first.",
  emMarked: "Marked as planned for an Emirati.",
  emUnmarked: "The plan was taken back.",
  emShow: "Show the effect",
  emHide: "Hide the effect",
  emCardTitle: "Emiratisation plan",
  emTargetYes: "As we read it, the rules pack gives a target for the " +
    "company's headcount on {day}.",
  emTargetNo: "Not computed: {why}.",
  bandUnder20: "under 20",
  bandMid: "20 to 49",
  bandLarge: "50 or more",
  pjHeadcount: "Headcount: {a} now, {b} if the post is filled.",
  pjBand: "Headcount band: {a} now, {b} if the post is filled.",
  pjHave: "Emiratis counted in skilled posts: {a} now, {b} if filled.",
  pjShare: "Share of skilled posts: {a} now, {b} if filled.",
  pjRequired: "Posts to be held by Emiratis, as we read the target: " +
    "{a} now, {b} if filled.",
  pjGap: "Posts still to fill: {a} now, {b} if filled.",
  pjMid: "Emiratis who joined in the period: {a} now, {b} if filled.",
  pjMidShort: "Appointments still to make: {a} now, {b} if filled.",
  pjNotCounted: "Not computed",
  pjUnder: "The pack finds no rule for fewer than 20 staff. That is not " +
    "the same as exempt.",
  pjNote: "As we read it. A projection from the company's own people and " +
    "the rules pack. It says nothing about a fine or a contribution, and " +
    "it does not say what any authority will accept.",
  pjAssume: "The post is counted as a skilled post held by an Emirati " +
    "from today, at the package on the request.",
  whyNoPay: "this request has no pay package, so the wage test cannot " +
    "be read",
  whySector: "the target that binds this sector was not confirmed in the " +
    "rules pack",
  whyMidInput: "HR has not recorded whether the company has notified, " +
    "which the 20 to 49 rule needs",
  whyNoTarget: "the rules pack states no target for this date",
  exEmTitle: "How the effect is worked out",
  exEmRules: "The rules this rests on, with source and status:",
  retTitle: "Candidate data retention",
  retLede: "How long the company keeps candidate data after a " +
    "requisition closes, and the candidates past that date. Every " +
    "action records a decision. Nothing is deleted.",
  retSetting: "Keep candidate data for this many months after a " +
    "requisition closes",
  retHelp: "This is the company's own choice. The law gives no number. " +
    "The storage-limitation principle of the personal data law (Federal " +
    "Decree-Law 45 of 2021) is the reason to choose one, as we read it.",
  retSettingTitle: "The company's retention period",
  retSave: "Save the period",
  retClear: "Clear the period",
  retSaved: "Retention period saved.",
  retCleared: "Retention period cleared.",
  retBad: "Enter a whole number of months, from 1 to 120.",
  retNoneSet: "Retention period not set: choose one",
  retNoneDue: "Nothing is due while no period is set.",
  retNow: "Period now: {n} months.",
  retDueTitle: "Past the retention date",
  retDueNone: "No candidate is past the retention date.",
  retColCand: "Candidate",
  retColClosed: "Requisition closed",
  retColLast: "Last activity",
  retColDue: "Retention date",
  retMark: "Mark reviewed",
  retErase: "Erase request",
  retKeep: "Keep with reason",
  retReason: "Reason (needed to keep)",
  retNeedReason: "Write a reason to keep the data.",
  retDoneReviewed: "Marked reviewed. Nothing was deleted.",
  retDoneErase: "Erasure request recorded for the owner process. " +
    "Nothing was deleted.",
  retDoneKeep: "Kept, with your reason. Nothing was deleted.",
  retDecidedTitle: "Decisions recorded",
  retDecidedNone: "No decision recorded yet.",
  retDecReviewed: "Reviewed",
  retDecErase: "Erasure requested",
  retDecKeep: "Kept: {reason}",
  retExplain: "How the date is worked out",
  retEx1: "The period is the company's own setting: {n} months after a " +
    "requisition closes. The product holds no period of its own.",
  retEx2: "A candidate is listed when the later of the day the " +
    "requisition closed and their last activity, plus those months, " +
    "is before {today}.",
  retEx3: "People hired, people kept in the talent pool with their " +
    "consent, and people on a requisition that is still open are not " +
    "listed.",
  retEx4: "As we read it, the storage-limitation principle asks that " +
    "personal data is not kept longer than its purpose needs. The law " +
    "gives no number, and this page does not say that any period meets it.",
  retEx5: "An action records a decision. An erasure request is passed to " +
    "the owner process. No data is deleted here.",
  retExNone: "No period is set, so nothing is due. Choose one above.",
  candRetNone: "Retention: no period set. Choose one.",
  candRetDue: "Retention date {date}, set by the company.",
  candRetOpen: "Retention: the requisition is still open.",
  candRetLink: "Open candidate data retention",
  linksTitle: "Cost of hire and data retention",
  noAccess: "Only HR and the General manager open this page.",
};

declare module "../types" {
  interface EnCatalogParts { hirecost: typeof hirecost }
}
