/** Arabic sweep: texts moved out of components (swIntelPay). */
export const swIntelPay = {
  // ---- Hub / parts / view ----
  hubTitle: "Pay intelligence",
  hubLede:
    "Figures from the engine, proposals that need a person's sign-off, " +
    "nothing that moves money.",
  hubBasis:
    "Estimates and proposals only. The company decides its own legal " +
    "settings.",
  hubJobLiability:
    "What the company would owe for end of service and unused leave today, " +
    "by the day and for the next year.",
  hubJobWps:
    "Problems in the salary file before it goes to the bank, with a " +
    "proposed fix for each and a re-check.",
  hubJobHoldback:
    "Commission held until the client pays, released on sign-off.",
  hubJobRecurring:
    "Recurring charges still paid for people who left, duplicates and " +
    "price jumps.",
  hubJobSlider:
    "Trade cash for leave, allowances or benefits with the cost to the " +
    "company held constant, consequences first.",
  hubJobLattice:
    "The next two grades, the skills they ask for and a labelled estimate " +
    "of the gratuity.",
  hubJobDependants:
    "Family visas, Emirates IDs, school allowance and air tickets, with " +
    "renewals started early.",
  hubJobTravel: "Per-diem and attendance for signed-off business trips.",
  hubJobSettings: "The settings this module adds, with their limits.",
  loading: "Loading",
  pageLiability: "Liability ticker",
  pageWps: "File check before the bank",
  pageHoldback: "Commission hold-back",
  pageRecurring: "Recurring charges",
  pageSlider: "Compensation slider",
  pageLattice: "Career lattice",
  pageDependants: "Dependants and allowances",
  pageTravel: "Business travel",
  pageSettings: "Pay intelligence settings",
  naTitle: "Not available",
  naLede: "It may have been removed, or it is not yours to open.",
  naHome: "Home",
  naGoHome: "Go to Home",
  // ---- Settings ----
  undo: "Undo",
  save: "Save the setting",
  setWpsYes: "Applies",
  setWpsNo: "Does not apply",
  setWpsUnconfirmed: "Not confirmed",
  setLede:
    "The choices this module adds to the company's configuration. The " +
    "company decides its own legal settings and remains the controller of " +
    "its data.",
  setAccrualTitle: "Accrual method (required)",
  setCurrent: "Current: {method}.",
  setNoneChosen: "none chosen",
  setNoneChosenCap: "None chosen",
  setEarmarkTitle: "Earmark proposals",
  setEarmarkAllow: "Allow earmark proposals on the liability ticker",
  setEarmarkBasis:
    "Off by default. A proposal moves no money and needs sign-off and a " +
    "bank connector; an escrow run by this product would need a licence, " +
    "so it is not offered.",
  setWpsTitle: "Does the wage protection system apply?",
  setOtherTitle: "Other settings",
  setChangesTitle: "Changes",
  setChangesLede: "Newest last. Take one back and the earlier value returns.",
  setChangesNone: "No change yet: the settings are the starting ones.",
  setMethod: "Method",
  setApplies: "Applies",
  setWpsNote:
    "Banks are excluded under Ministerial Resolution 340 of 2026, Art " +
    "4(10) (read in the English and the Arabic text). Whether an insurer " +
    "is covered was not found, so an insurer starts at \"not confirmed\" " +
    "and is treated as in scope until a person records the evidence.",
  setEvidence: "Evidence (who confirmed it, and where)",
  setHoldNote:
    "A wage that is due cannot be held back. This is only for a commission " +
    "plan whose written terms say commission is earned when the client " +
    "pays. It cannot be turned on without the clause and the date the " +
    "people on the plan accepted it. Off by default.",
  setShareHeld: "Share held (%)",
  setPlanClause: "Plan clause (reference and wording)",
  setAcceptedOn: "Accepted on",
  setHoldOn: "Turn hold-back on",
  setHoldSave: "Save hold-back",
  setHoldOff: "Turn it off",
  setPriceJump: "Price jump flagged above (percent)",
  setRenewalLead: "Dependants' renewal starts this many days early",
  setPerDiemCount: "Per-diem days count",
  setDayEach: "Each calendar day away",
  setDayNights: "Nights away",
  // ---- dependants ----
  basis: "Basis",
  taskMade: "Task made",
  depLede:
    "Family visas and Emirates IDs, and the school and air-ticket " +
    "allowances, with the balance left. Renewals start {days} days before " +
    "an expiry.",
  depColRelation: "Relation",
  depColVisaEnds: "Visa ends",
  depColEidEnds: "Emirates ID ends",
  depAllowancesLeft: "Allowances left",
  depColAllowance: "Allowance",
  depColLeft: "Left",
  depSchoolNamed: "School fees, {name}",
  depAirTickets: "Air tickets",
  depOfLeft: "{rest} of {allowed}",
  depOfLeftTail: "{rest} of {allowed} left",
  depSponsor: "Sponsor",
  depBlocker: "Blocker",
  depNone: "No dependants are registered.",
  depRegister: "Register",
  depCaption: "Dependants",
  depColDependant: "Dependant",
  depColRenewal: "Renewal starts",
  depDocVisa: "Visa",
  depDocId: "ID",
  depInDays: {
    one: " (in {count} days)",
    other: " (in {count} days)",
  },
  depStartNow: "Start now",
  depDatesAlso: "The dates are also in the expiring papers list:",
  depOpenIt: "open it",
  depNoTerms: "No allowance terms are entered for this person.",
  depAllowances: "Allowances",
  depAllowancesLede:
    "Contractual, not statutory. A claim over what is left is refused with " +
    "the number left.",
  depAllowed: "Allowed",
  depUpTo: "Up to",
  depEach: "each",
  depClaimFor: "Claim for",
  depSchool: "School fees",
  depAirTicketOne: "An air ticket",
  depChild: "Child",
  depAmount: "Amount (AED)",
  depNote: "Note (the invoice or booking)",
  depRecord: "Record the claim",
  depClaimsYear: "Claims this year",
  depAirTicket: "Air ticket",
  // ---- holdback ----
  holdHeldUntil: "Held until clients pay",
  holdLinesRule:
    "{pct}% of each sale's commission, under the plan clause \"{clause}\", " +
    "accepted {date}",
  holdReleasedSignOff: "Released on sign-off",
  holdReleasedNote: "Client paid and the release signed off",
  holdPayableNow: "Payable now",
  holdPayableNote: "The commission to pay, less what is still held",
  holdClientPaid: "client paid {date}",
  holdReleasedBy:
    "The held share is released by the General manager once the client's " +
    "payment is recorded.",
  holdOpenPage: "Open the hold-back page",
  holdPdfHeading: "Hold-back until clients pay",
  holdPdfPara:
    "{pct}% of each sale's commission is held until the client pays, under " +
    "plan clause \"{clause}\" (accepted {date}). The figures above are " +
    "unchanged.",
  holdColClient: "Client",
  holdColInvoice: "Invoice",
  holdColSale: "Sale",
  holdColState: "State",
  holdColNext: "Next step",
  holdColPerson: "Person",
  holdColShare: "Held share",
  holdLede:
    "A share of each salesperson's commission is held until the client's " +
    "payment is recorded, then released on sign-off.",
  holdRuleOff:
    "No hold-back rule is on, so every commission statement is paid as it " +
    "is today. A rule needs the plan clause and the date people accepted " +
    "it:",
  holdSetInSettings: "set it in the settings",
  holdRuleOn:
    "Rule: {pct}% of each sale's commission is held until the client pays, " +
    "under the plan clause \"{clause}\", accepted {date}.",
  holdTakeBack: "Take the rule back",
  holdReady: "Ready to release",
  holdReleased: "Released",
  holdNotOnPlan: "You are not on the commission plan.",
  holdCommissionToPay: "Commission to pay",
  holdHeld: "Held",
  holdSalesLinesOf: "Sales lines of {name}",
  holdDue: "due {date}",
  holdNotHeld: "Not held",
  holdClawback: "Clawback at the plan rate",
  holdFromHeld: "from the held share,",
  holdCarried: "carried to a later statement within the Article 25 caps",
  holdRuleOffShort: "Rule off",
  holdDatePaid: "Date the client paid, {invoice}",
  holdRecordPaid: "Record client paid",
  holdSignOff: "Sign off release",
  holdWaiting: "Waiting for the General manager to sign off the release",
  holdRecordCancel: "Record cancelled sale",
  holdNoRule: "No rule is on",
  holdPdfSubtitle: "{pct}% held until the client pays",
  // ---- lattice ----
  latLedeOffice:
    "Any person's next two grades and what the roles there ask for.",
  latLedeManager:
    "Your team's next grades and the skills they ask for, without any pay.",
  latLedeSelf: "Your next two grades and what the roles there ask for.",
  latTeamMember: "Team member",
  latPerson: "Person",
  latNoOne: "No one to show.",
  latBasis:
    "A promotion is not promised: this is a map of what the company's own " +
    "roles ask for.",
  latNow: "Now: {level}",
  latNextNew: "Next: {level} (new level)",
  latNextSame: "Next: {level} (a step in the same level)",
  latAfterNew: "After that: {level} (new level)",
  latAfterSame: "After that: {level} (a step in the same level)",
  latTop: "This is the top of the ladder.",
  latGrade: "Grade {code}",
  latBandStarts: "Band starts at",
  latSameLevel:
    "The same level as now: no new skills are asked, only more time and " +
    "results in the role.",
  latNoRole: "No role at this grade in the person's department.",
  latRoles: "Roles here: {titles}.",
  latNewAsks: "What is asked that the current role does not list",
  latCompetencies: "Competencies at this level",
  latEosTitle: "End-of-service estimate",
  latEosLede: "From the labour-law formula, run by the engine.",
  latEstimate: "Estimate",
  latColAfter: "After",
  latColOn: "On",
  latColCurrent: "At the current basic",
  latColNext: "If the basic were the next grade's lowest",
  latColNote: "Note",
  latYears: {
    one: "{count} years",
    other: "{count} years",
  },
  latNotApplicable: "Not applicable",
  latNone: "None",
  latGrades: "Grades",
  latColStep: "Step",
  latColLevel: "Level",
  latColAsks: "New asks",
  latCodeNow: "{code} (now)",
  latNoAsks: "No new asks",
  // ---- liability ----
  liabNoMethod: "No method chosen",
  liabLede:
    "What the company would owe for end of service and unused leave if " +
    "each person left on {date}, from the engine.",
  liabTotalOwed: "Total owed today",
  liabEos: "End of service",
  liabUnusedLeave: "Unused leave",
  liabPeople: "People counted",
  liabRulePack: "From the rule pack",
  liabEosSource: "End of service: {status} source",
  liabLeaveStatus: "Unused leave: {status}",
  liabAudFigure: "The auditor's figure is",
  liabAudEntitlement: "; the computed entitlement is",
  liabAudDiff: "; the difference is",
  liabTickTitle: "Ticking by the day",
  liabTickLede:
    "{date} to the end of the month. Tomorrow's figure moves by the amount " +
    "below.",
  liabTickLedeShort: "{date} to the end of the month. ",
  liabFinanceSeat:
    "The finance seat reads company totals, not one person's pay.",
  liabRestOn: "What the figures rest on",
  liabAssumptions: "Forecast assumptions: {text}",
  liabAccrual: "Accrual method",
  liabRequiredNone: "Required: none chosen",
  liabChosen: "Chosen",
  liabChooseMethod: "Choose a method",
  liabAuditorDecides: "Your auditor decides which method the accounts use.",
  liabAuditorFigure: "Auditor's figure (AED)",
  liabSetMethod: "Set method",
  liabOpenSettings: "Open the settings",
  liabForecastTitle: "Month by month, next 12 months",
  liabForecastLede:
    "The liability at each month end, how it moves, and the cash that " +
    "would leave for planned leavers (their settlement is due within 14 " +
    "days of the last working day).",
  liabByMonth: "Liability by month",
  liabColMonthEnd: "Month end",
  liabColLiability: "Liability",
  liabColChange: "Change",
  liabColCash: "Cash out to leavers",
  liabColWho: "Who",
  liabDated: "Dated events",
  liabLeavers: "Planned leavers",
  liabLeaversLede:
    "Entered by HR. The forecast takes each person off the ticker after " +
    "their last day and pays the settlement.",
  liabLastDay: "last day {date}",
  liabChoosePerson: "Choose a person",
  liabLastWorking: "Last working day",
  liabReason: "Reason",
  liabAddLeaver: "Add planned leaver",
  liabEarmarkTitle: "Earmark (a proposal)",
  liabEarmarkLede:
    "Setting money aside for this liability is a proposal. It needs " +
    "sign-off and a bank connector, and this product never holds or moves " +
    "money: an escrow of its own would need a licence. The named " +
    "alternative scheme under Article 51(8) is a seam, not built; it was " +
    "not read in full.",
  liabEarmarkOff: "Earmark proposals are off. They are an optional setting;",
  liabEarmarkTurnOn: "turn them on in the settings",
  liabEarmarkRest: "if the company wants to record proposals.",
  liabBlocked: "Blocked until a method is chosen.",
  liabWaitingSign: "Waiting for sign-off",
  liabSignedWaiting: "Signed off; waiting for a bank connector (not set up)",
  liabDeclined: "Declined",
  liabProposal: "Proposal to earmark {amount} as at {date}",
  liabSignOff: "Sign off",
  liabDecline: "Decline",
  liabDeclineTitle: "Decline this earmark proposal",
  slDeclineTitle: "Decline this compensation proposal",
  liabTakeBack: "Take back the decision",
  liabWithdraw: "Withdraw",
  liabPropose: "Propose an earmark",
  liabProposeNeeds: "Needs the setting on and a chosen method",
  liabByPerson: "By person",
  liabByPersonLede: "Each line is the engine's figure for that person today.",
  liabByPersonCap: "Liability by person",
  liabLeaveDays: "Leave days",
  liabLeaveValue: "Leave value",
  liabTotal: "Total",
  liabNotEligible: "Not yet eligible",
  liabNotApplicableUae: "Not applicable (UAE national)",
  liabNotSupported: "Not supported",
  // ---- recurring ----
  recLede:
    "Licences, retainers, cards and fees that may no longer be right. Each " +
    "finding has next steps you can turn into tasks.",
  recOpenFindings: "Open findings",
  recAtStake: "At stake each month",
  recLinesLooked: "Lines looked at",
  recDismissed: "Dismissed",
  recFinanceSeat:
    "The finance seat sees company charges, not the ones tied to one " +
    "person.",
  recAMonth: "a month.",
  recNoOpen: "No open finding.",
  recHide: "Hide dismissed",
  recShow: "Show dismissed too",
  recKind: "Kind",
  recSupplier: "Supplier",
  recLines: "The lines",
  recEvidence: "Evidence",
  recColMonth: "Month",
  recColBilled: "Billed",
  recColRef: "Reference",
  recColAmount: "Amount",
  recNextSteps: "Next steps",
  recNextStepsLede:
    "Each one becomes a task for the person who does it. The product " +
    "cancels nothing and contacts no supplier.",
  recMakeTask: "Make a task",
  recTakeTaskBack: "Take the task back",
  recNotProblem: "Not a problem?",
  recDismissReason: "Dismiss with a reason",
  recDismissedWhy: "Dismissed: {reason}",
  recColFinding: "Finding",
  recEachMonth: "Each month",
  // ---- slider ----
  slTo: "to",
  slLede:
    "Trade cash for something else with the total cost to the company held " +
    "the same. The consequences are shown before anything can be proposed.",
  slTrade: "Trade",
  slTakeFrom: "Take the cash from",
  slAllowFirst: "Cash allowances first, then basic",
  slBasicFirst: "Basic first, then allowances",
  slLocked: "Locked: not offered",
  slMakeProposal: "Make it a proposal",
  slHaveRead: "I have read the consequences above",
  slSaveProposal: "Save as a proposal",
  slBasicMonth: "Basic salary a month",
  slAllowMonth: "Cash allowances a month",
  slCostCash: "Cost to the company, cash",
  slWhatChanges: "What changes (read this first)",
  slWhatChangesLede: "Worked out by the engine from the numbers you set above.",
  slMove: "Move a slider to see the consequences.",
  slConsequences: "Consequences",
  slColWhat: "What",
  slColBeforeAfter: "Before and after",
  slColWhy: "Why it moves",
  slCashTaken: "Cash is taken from the part you chose.",
  slCostMonth: "Cost to the company a month",
  slHeldSame:
    "Held the same: what you give up equals what the company spends on the " +
    "benefits",
  slGratNow: "Gratuity if leaving today",
  slBasicOnly: "Basic wage only (Art 51).",
  slGratFive: "Gratuity after five more years",
  slEngineDate:
    "The engine at that date with the basic shown; no pay rise assumed.",
  slOneDay: "One day of unused leave",
  slPaidBasic: "Paid on the basic wage.",
  slBaseRules: "The rule pack's base rules",
  slContractChange: "Contract wording that would change",
  slProposals: "Proposals",
  slProposalsLede:
    "A proposal changes nothing until the employee has agreed and the " +
    "General manager has signed it off.",
  slNoProposal: "No proposal yet.",
  slSignedOff: "Signed off",
  slAgreedWaiting: "Agreed by the employee; waiting for sign-off",
  slWaitingAgree: "Waiting for the employee's agreement",
  slAgreedOn: "Agreed on {date}.",
  slIAgree: "I agree",
  slRecordAgree: "Record the employee's agreement",
  slNeedsAgree: "Needs the employee's agreement first",
  slWithdrawAgree: "Withdraw agreement",
  slWithdrawProposal: "Withdraw the proposal",
  slDocTitle: "Compensation proposal",
  slDocChanges: "What changes",
  slDocBasicBefore: "Basic salary before",
  slDocBasicAfter: "Basic salary after",
  slDocCostBefore: "Cost to the company before",
  slDocCostAfter: "Cost to the company after",
  slDocContract: "Contract wording",
  // ---- travel ----
  travelLede:
    "Per-diem from the company's own rate table for signed-off trips, the " +
    "days marked as business travel and an expense draft.",
  travelSeeded:
    "The trips are seeded for the demo; in the product they come from " +
    "signed-off travel requests.",
  travelSettled: "Settled into a draft",
  travelNeedsRate: "Needs a rate",
  travelReady: "Ready to settle",
  travelTripLine: "{purpose}. {from} to {to}, signed off on {on} by {by}.",
  travelDaysAt: "day(s) at",
  travelADayEq: "a day =",
  travelRateSource: "Rate source: {source}.",
  travelAttendance: "Attendance shows \"Business travel\" on:",
  travelExpenseDraft: "Expense draft: {title}, total",
  travelDraftOnly:
    "A draft only: it goes through the expense chain's own sign-off.",
  travelSettle: "Settle into an expense draft",
  travelRates: "Per-diem rates",
  travelRatesLede:
    "The company's own table. A rate without a source cannot be saved, and " +
    "the product holds no rates of its own.",
  travelRateTail: "a day. Source: {source}. Entered {date}.",
  travelDestination: "Destination",
  travelRateDay: "Rate a day (AED)",
  travelSource: "Source (the policy and its date)",
  travelSaveRate: "Save the rate",
  travelColTraveller: "Traveller",
  travelColFrom: "From",
  travelColTo: "To",
  travelColDays: "Days",
  travelColPerDiem: "Per diem",
  // ---- wps ----
  wpsLastLine: "The file's last line",
  wpsLede:
    "Problems in the {file} before it goes to {bank}, each with a proposed " +
    "fix you pick, then a check again.",
  wpsNoteNo:
    "The wage protection system does not apply to this company, so this is " +
    "a check of {bank} file only.",
  wpsNoteUnconfirmed:
    "Whether the wage protection system applies is not confirmed; it is " +
    "treated as applying.",
  wpsChange: "Change this in the settings",
  wpsLines: "Lines in the file",
  wpsProblems: "Problems found",
  wpsFixed: "Fixed in this copy",
  wpsFixList: "Fix list",
  wpsFixLede:
    "Nothing changes until you pick a fix. A fix edits the copy below, " +
    "never the pay run.",
  wpsNothing: "Nothing to fix: the check finds no problem in this copy.",
  wpsCheckAgain: "Check again",
  wpsRechecked:
    "Checked again: {cleared} of {total} problems cleared, {rest} left.",
  wpsNotesApply: {
    one: "{count} of your bank notes also apply.",
    other: "{count} of your bank notes also apply.",
  },
  wpsUndoLast: "Undo the last fix",
  wpsBankCodes: "The bank-code table held here is partial and old.",
  wpsChecking: "What is being checked",
  wpsPasted: "Text you pasted.",
  wpsSampleNote: "A sample file with faults added, to walk through the fixes.",
  wpsMonthNote: "This month's file, as the pay run builds it.",
  wpsBackMonth: "Back to this month's file",
  wpsLoadSample: "Load the sample with faults",
  wpsOpenFix: "Open the pay run's fix step",
  wpsPasteLabel: "Or paste file text to check",
  wpsCheckText: "Check this text",
  wpsClear: "Clear the pasted text",
  wpsEnding: "ending {digits}",
  wpsRouting: "Routing code {tail}",
  wpsWhoLine: "{who}, line {line}",
  wpsNow: "Now:",
  wpsUseFix: "Use this fix",
  wpsNotesTitle: "Bank rule notes",
  wpsNotesLede:
    "Format notes a person entered from {bank}'s own guide. A note with no " +
    "check is a reminder and is never claimed as checked. A note without a " +
    "source cannot be saved.",
  wpsNoteMeta: "Source: {source}. Entered by {name} on {date}.",
  wpsReminderDot: "Reminder only.",
  wpsChecked: "Checked: {what} {value}.",
  wpsIbanDigits: "IBAN bank digits",
  wpsRoutingWord: "routing code",
  wpsBank: "Bank",
  wpsChooseBank: "Choose a bank",
  wpsSource: "Source (the bank's document and date)",
  wpsCheckOptional: "Check ( optional)",
  wpsReminderOnly: "Reminder only",
  wpsIbanEqual: "IBAN bank digits equal",
  wpsRoutingEquals: "Routing code equals",
  wpsValue: "Value",
  wpsSaveNote: "Save note",
  wpsColLine: "Line",
  wpsColProblem: "Problem",
  wpsDocSample: "Sample file with faults",
  wpsDocMonth: "This month's file",
  wpsLeftAfter: "Left after the fixes applied to the copy",
} as const;

declare module "../types" {
  interface EnCatalogParts { swIntelPay: typeof swIntelPay }
}
