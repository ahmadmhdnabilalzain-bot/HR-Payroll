/** Arabic sweep: texts moved out of components (swDesk). */
export const swDesk = {
  // ---- DeskRouter and ui ----
  routerLoading: "Loading",
  frontTitle: "Daily work",
  frontLede: "Small tools for the jobs people repeat most. Each one reads " +
    "the app's own records and proposes; a person books or signs off.",
  frontNone: "Nothing here is open to your seat.",
  uiHome: "Home",
  uiNaTitle: "Not available",
  uiNaLede: "It may have been removed, or it is not yours to open.",
  uiGoHome: "Go to Home",
  uiNotOn: "{title} is not on for your company",
  // ---- access ----
  accessTitle: "Access review for leavers",
  accessBack: "Access review",
  accessLede: "The company's own systems each leaver must lose, and the " +
    "equipment still held, with a task for IT to close what is open.",
  accessStatLeaving: "Leaving or recently left",
  accessStatOpen: "Systems still open",
  accessStatLate: "Past the last day with access open",
  accessEmpty: "No one is leaving or has left in the last 90 days.",
  accessListLabel: "Leavers",
  accessBasis: "Read from: the leaving list, the staff list and IT's record " +
    "of equipment. The list of systems is the company's own entry: " +
    "company-owned systems only, no personal account and no private message " +
    "is read. Marking a system closed records that a person did it; this " +
    "page closes nothing itself.",
  accessPillClosed: "All closed",
  accessPillLate: "Late: access still open",
  accessPillOpen: "Access open",
  accessMetaLeaving: "{role}. Last working day {day}.",
  accessMetaLeft: "{role}. Left on {day}.",
  accessSystemsFor: "Systems for {name}",
  accessClosedOn: "Closed {day}",
  accessMarkOne: "Mark {system} closed",
  accessToastClosed: "Marked closed.",
  accessEquipment: "Equipment still held: {list}.",
  accessToastMany: "{n} marked closed.",
  accessMarkAll: "Mark all {n} closed",
  accessToastBooked: "Review booked for IT.",
  accessBookBtn: "Book the review for IT",
  accessBookedPill: "Review booked for IT",
  // ---- agency ----
  agencyTitle: "Agency placements",
  agencyLede: "Each hire from a recruitment agency, the guarantee in the " +
    "agreement, and what happens if the person leaves inside it.",
  agencyStatPlacements: "Placements",
  agencyStatInside: "Inside the guarantee",
  agencyStatLeft: "Left inside it",
  agencyStatHold: "Fee on hold",
  agencyEmpty: "No agency placements.",
  agencyBasis: "Read from: the fees ledger (who was hired through an agency " +
    "and the fee), the staff list (start and leaving dates) and the " +
    "guarantee days the company entered from each agreement. A proposal " +
    "only; the agreement's own words decide.",
  agencyMeta: "{role}, from {agency}. Started {start}; guarantee {days} " +
    "days, to {end} ({ref}).",
  agencyDaysLeft: "{n} days left.",
  agencyLeftOn: "Left {day}.",
  agencyFee: "Fee {amount}",
  agencyHeld: "Held",
  agencyHoldBtn: "Hold the fee",
  agencyToastHold: "Fee held, as a proposal.",
  agencyBookBtn: "Book the follow-up",
  agencyToastBook: "Follow-up booked as a task.",
  agencyCreditBtn: "Credit note received",
  agencyToastCredit: "Credit note recorded.",
  agencyReplaceBtn: "Replacement found",
  agencyToastReplace: "Replacement recorded.",
  // ---- asof ----
  asofTitle: "The company on a date",
  asofLede: "Move the date to see who was employed then, or will be, and the " +
    "figures the engine gives for it.",
  asofDate: "Date",
  asofDaysFrom: "Days from today",
  asofToday: "Today: {day}.",
  asofPast: "In the past: {day}.",
  asofFuture: "In the future: {day}.",
  asofStatPeople: "People employed",
  asofStatBasic: "Monthly basic pay",
  asofStatEos: "End of service, computed",
  asofStatLeave: "Unused leave",
  asofByDept: "By department",
  asofColDept: "Department",
  asofColPeople: "People",
  asofSince: "Since then: {text}",
  asofJoined: "joined {names}.",
  asofLeft: "left {names}.",
  asofEventsLabel: "Dated events",
  asofEventsTitle: "Dated events from today to then",
  asofEventsEmpty: "No dated events in that time.",
  // ---- bonus ----
  bonusTitle: "Bonus pool drafts",
  bonusLede: "Try ways of sharing the pool, compare them, and send one for " +
    "sign-off. A draft pays nothing.",
  bonusStatPool: "Pool entered by finance",
  bonusStatDrafts: "Drafts",
  bonusStatWaiting: "Waiting for sign-off",
  bonusStatSigned: "Signed off",
  bonusEmpty: "No drafts yet. Save one above.",
  bonusBasis: "Read from: the staff list, each person's monthly basic pay " +
    "and the pool the finance team entered ({by}, {on}). The split is the " +
    "rule applied to the staff list; the odd fils go to the largest share. " +
    "People still to start are left out. A draft changes no pay; the pay run " +
    "is never touched here. This is separate from the off-cycle bonus runs " +
    "under Pay: the pool here is the annual one the finance team entered, " +
    "and nothing is posted to those runs.",
  bonusStateDraft: "A draft",
  bonusStateSent: "Waiting for sign-off",
  bonusStateSigned: "Signed off",
  bonusStateDeclined: "Declined",
  bonusErrName: "Give the draft a name.",
  bonusErrPool: "Enter a pool above zero.",
  bonusToastSaved: "Draft saved.",
  bonusFieldName: "Name of the draft",
  bonusFieldRule: "How to share it",
  bonusFieldPool: "Pool to test, in dirhams",
  bonusFieldProbation: "People on probation are in the split",
  bonusSaveBtn: "Save the draft",
  bonusCompareLabel: "Drafts side by side",
  bonusColDraft: "Draft",
  bonusColHow: "How",
  bonusColPool: "Pool",
  bonusColPeople: "People",
  bonusColAverage: "Average",
  bonusColLargest: "Largest",
  bonusColState: "State",
  bonusBaseline: "Baseline",
  bonusMeta: "{rule}; {n} people; saved {day} by {name}.",
  bonusMetaDecided: "{state} {day} by {name}.",
  bonusLine: "Pool {pool}, average share {average}, largest {largest}.",
  bonusByDept: "By department",
  bonusColDept: "Department",
  bonusColTotal: "Total",
  bonusSendBtn: "Send for sign-off",
  bonusToastSent: "Sent for sign-off, as a task.",
  bonusDiscardBtn: "Discard",
  bonusToastDiscard: "Draft discarded.",
  bonusSignBtn: "Sign off",
  bonusToastSign: "Signed off.",
  bonusDeclineBtn: "Decline",
  bonusToastDecline: "Declined.",
  bonusWaitingFor: "Waiting for {name}.",
  // ---- concierge ----
  conciergeTitle: "Where do I go?",
  conciergeLede: "Say what you want to do, in a few words. The page points " +
    "to the screens that fit.",
  conciergeField: "What do you want to do?",
  conciergeExamples: "Examples",
  conciergeNone: "No screen fits those words. Try the main word of the job, " +
    "such as leave, payslip, letter, visa or expense, or use the search box " +
    "at the top.",
  conciergePlaces: "Places that fit",
  conciergeMatched: "{where}. Matched on: {words}.",
  conciergeBasis: "Read from: the names and keywords of the screens your " +
    "seat can open, and the company's own questions. It matches words and " +
    "sends you on; it does not read your records or answer questions about " +
    "them, and it keeps nothing you type.",
  conciergeWherePeople: "People",
  conciergeWhereTime: "Time",
  conciergeWherePay: "Pay",
  conciergeWhereReports: "Reports",
  conciergeWhereSetup: "Setup",
  conciergeWhereRequests: "Requests",
  conciergeWhereMe: "Me",
  conciergeWhereHome: "Home",
  conciergeWhereQuestions: "Questions",
  // ---- courier ----
  courierTitle: "Paper letters",
  courierLede: "Letters that go out as signed originals: from ready to " +
    "delivered, one step at a time, with a run sheet for whoever carries " +
    "them.",
  courierStatQueue: "In the queue",
  courierStatLate: "Late",
  courierStatReady: "Ready for a courier",
  courierReadyNote: {
    one: "{count} original is printed, signed and stamped.",
    other: "{count} originals are printed, signed and stamped.",
  },
  courierMarkAll: "Mark all as sent",
  courierBookRun: "Book the courier run",
  courierToastRun: "Courier run booked as a task.",
  courierToastSent: {
    one: "{count} item marked sent.",
    other: "{count} items marked sent.",
  },
  courierEmpty: "Nothing to send.",
  courierBasis: "Read from: signed letters of the kinds the company sends on " +
    "paper, and its own list of other originals. The step marks are what " +
    "people recorded; nothing is sent or posted by this page.",
  courierDelivered: "Delivered",
  courierMetaHand: "For {name}. Goes to {dest}; signed in ink by {signer}; " +
    "due {due}; by hand.",
  courierMetaCourier: "For {name}. Goes to {dest}; signed in ink by " +
    "{signer}; due {due}; by courier.",
  courierSteps: "Steps",
  // ---- cover ----
  coverTitle: "Cover while away",
  coverLede: "Who is away now or in the next month, what they leave open, " +
    "and who could hold each task. You book it; nothing moves by itself.",
  coverStatAway: "Away now or soon",
  coverStatTasks: "Tasks needing cover",
  coverBooked: "Cover booked",
  coverEmpty: "No one in your view is away in the next month with open work.",
  coverAbsences: "Absences",
  coverBasis: "Read from: booked leave and leave waiting for a decision, " +
    "open tasks, departments and roles. A colleague is proposed only if they " +
    "are in for the whole span; no message or document is read, and no " +
    "person is scored.",
  coverToastBooked: {
    one: "Cover booked for {count} task.",
    other: "Cover booked for {count} tasks.",
  },
  coverPillBooked: "Leave booked",
  coverPillWaiting: "Leave waiting for a decision",
  coverAwayLine: "Away {from} to {to}, back {back}.",
  coverNoTasks: "No open tasks.",
  coverOpenTasks: {
    one: "{count} open task.",
    other: "{count} open tasks.",
  },
  coverColTask: "Task",
  coverColDue: "Due",
  coverColProposed: "Proposed cover",
  coverColStatus: "Status",
  coverBookBtn: {
    one: "Book cover for {count} task",
    other: "Book cover for {count} tasks",
  },
  coverWaitNote: "Cover can be booked once the leave is decided.",
  coverStatusDeclined: "Declined",
  coverStatusNone: "No one free",
  coverStatusProposed: "Proposed",
  coverWhenBefore: "Before they go",
  coverWhenAway: "While away",
  coverNobody: "Nobody is free",
  coverToastDeclined: "Cover declined for this task.",
  coverDeclineBtn: "Decline",
  // ---- dates ----
  datesTitle: "Check dates before you ask",
  datesLede: "Pick the days you want off. The page shows how much of your " +
    "team is in on each one, and anything in the company's calendar.",
  datesFirst: "First day",
  datesLast: "Last day",
  datesStatChecked: "Days checked",
  datesStatTeam: "Team size",
  datesStatThin: "Days with thin cover",
  datesByDay: "Cover by day",
  datesAsk: "Ask for these days",
  datesBasis: "Read from: booked leave and leave waiting for a decision, who " +
    "reports to whom, and the dates the company entered in its calendar. " +
    "Cover is thin when fewer than {pct} in 100 of the team are in; a " +
    "company may set its own line. Checks span at most {max} days.",
  datesHidden: "Counts hidden: small team",
  datesNoTeam: "No team to compare",
  datesIn: "{in} of {team} in",
  datesThin: "Thin cover",
  datesAsked: "{n} asked",
  datesOwn: "Your leave ({own})",
  // ---- equity ----
  equityTitle: "Share plans",
  equityLede: "Who holds how many units, how many have vested, and the value " +
    "at the price finance entered.",
  equityEmpty: "No share plans.",
  equityBasis: "Read from: the plans and grants as the company entered them, " +
    "and the unit price and pool as the finance team typed them, each with " +
    "its date. Vesting follows the plan's terms. The product values nothing, " +
    "forecasts nothing and shows no value for a coming date. The plan's own " +
    "documents decide.",
  equityUnits: {
    one: "{n} unit",
    other: "{n} units",
  },
  equityNotReviewed: "Not yet reviewed",
  equityReviewed: "Reviewed {day}",
  equityPrice: "Price per unit {amount}, entered {day} by {by}. Vests evenly " +
    "over {months} months after {cliff}.",
  equityStatHolders: "Holders",
  equityStatGranted: "Units granted",
  equityStatVested: "Units vested",
  equityStatValue: "Vested value",
  equityHolders: "Holders: {name}",
  equityColPerson: "Person",
  equityColGranted: "Granted",
  equityColVested: "Vested",
  equityColValue: "Value",
  equityColNext: "Vests next",
  equityColPool: "Pool share",
  equityFull: "Fully vested",
  equityNext: "{units} units on {day}",
  equityPool: "Pool for {year} typed by finance on {day}: {amount}, shared " +
    "by units granted.",
  equityToastReviewed: "Marked reviewed.",
  equityReviewBtn: "Mark the statement reviewed",
  equityToastAsk: "Question booked for finance.",
  equityAskBtn: "Ask finance to confirm the price",
  equityAsked: "Finance asked to confirm the price",
  // ---- fuel ----
  fuelTitle: "Fuel card fills",
  fuelLede: "The month's fills, and the few worth a question.",
  fuelOff: "The fleet is not on for your company, so there are no fuel lines " +
    "to read.",
  fuelStatFills: "Fills this month",
  fuelStatLook: "To look at",
  fuelStatDone: "Asked or marked fine",
  fuelStatTie: "Cars that agree with the statement",
  fuelOf: "{n} of {total}",
  fuelEmpty: "Nothing to look at.",
  fuelBasis: "Read from: the fleet's cars, who held them and when, and this " +
    "month's fuel-card lines. The fleet list keeps one line a month; the day " +
    "lines here are sample detail that adds up to it, and a count at the top " +
    "says so car by car. A fill is shown when no one held the car that day, " +
    "the car was in the workshop, or it came within {days} days of the last. " +
    "Leave and travel are not read. A flag is a question; no one is judged " +
    "by it.",
  fuelPillLook: "To look at",
  fuelPillFine: "Marked fine",
  fuelPillAsked: "Driver asked",
  fuelNoDriver: "No driver on record",
  fuelHeldBy: "Held by {name}",
  fuelFill: "Fill {amount}",
  fuelFineBtn: "Looked, it is fine",
  fuelToastFine: "Marked fine.",
  fuelAskHr: "Ask HR to check",
  fuelAskDriver: "Ask the driver",
  fuelToastAsk: "Question sent as a task.",
  fuelAllFills: "All fills",
  fuelColDay: "Day",
  fuelColCar: "Car",
  fuelColHeld: "Held by",
  fuelColFill: "Fill",
  fuelColNote: "Note",
  fuelNone: "None on record",
  // ---- landing ----
  landingTitle: "First weeks",
  landingNaLede: "That plan is not here, or it is not yours to open.",
  landingBackList: "Back to the list",
  landingLede: "Each new starter's first weeks as one plain list: who does " +
    "what, and by when. Dates count from the start date.",
  landingStatNew: "New starters",
  landingStatLate: "Steps late",
  landingStatWeek: "Due this week",
  landingEmptyEmployee: "You are past your first weeks, so there is nothing " +
    "for you here.",
  landingEmptyOther: "Nobody new in the last two months, and no offer " +
    "waiting to start.",
  landingBasis: "Read from: the staff list (start dates), accepted offers " +
    "waiting to start, and the company's checklist. Nothing is sent to " +
    "anyone until a person books a step.",
  landingNotStarted: "Not started",
  landingStarted: "Started",
  landingRowMeta: "{role}, starts {day}. {progress}.",
  landingNext: "Next: {title}, due {day}.",
  landingMine: "Your first weeks",
  landingOne: "First weeks: {name}",
  landingPlanLede: "{role}, starting {day}. {progress}.",
  landingStatDone: "Done",
  landingStatLate2: "Late",
  landingSteps: "Steps",
  landingStepMeta: "{owner}, due {day}. {note}",
  landingToastDone: "Step marked done.",
  landingMarkDone: "Mark done",
  landingToastBook: "Task booked for the owner.",
  landingBookTask: "Book a task",
  landingTaskBooked: "Task booked.",
  landingOpenRecord: "Open this plan as a record",
  landingPlanBasis: "The list is the company's own, with dates counted from " +
    "the start date. It does not say what any authority requires; the PRO " +
    "desk files anything that goes to one.",
  // ---- paste ----
  pasteTitle: "Write a leave request",
  pasteLede: "Type or paste what you want, such as a message you were about " +
    "to send. The page shows what it understood. Nothing is sent until you " +
    "press Send.",
  pasteNoDates: "I could not find dates in that. Write them like \"{a}\" or " +
    "\"{b}\".",
  pasteNotForYou: "That leave type is not open to you.",
  pasteNeedsProof: "This leave needs a file with the request. Open the " +
    "request form and attach it there.",
  pasteNoApprover: "There is no one set to decide your requests. Ask HR.",
  pasteNotFound: "Not found",
  pasteYourWords: "Your words",
  pasteExamples: "Examples",
  pasteUnderstood: "What I understood",
  pasteLeaveType: "Leave type",
  pasteAssumed: "(assumed: no leave word found)",
  pasteFirst: "First day",
  pasteLast: "Last day",
  pasteDays: "Days counted",
  pasteGoesTo: "Goes to",
  pasteNoOne: "No one is set",
  pasteSend: "Send the request",
  pasteOpenForm: "Open the request form",
  pasteBasis: "Read from: your words, the leave types open to you, your " +
    "balance, the requests you already have, the company's calendar and who " +
    "decides your requests. It reads dates and leave words only, keeps " +
    "nothing, and guesses nothing it can say it does not know. Sending adds " +
    "a waiting request exactly as the request form does. Leave only; for " +
    "letters, use \"Leave or letter?\".",
  pasteReady: "Ready to send",
  pastePasses: "It passes the request form's checks.",
  // ---- safety ----
  safetyTitle: "Short safety trainings",
  safetyBack: "Short trainings",
  safetyLede: "Short texts from the company, a minute or two each. Read one " +
    "and tap to say you have.",
  safetyStatTrainings: "Trainings",
  safetyStatMine: "You have confirmed",
  safetyOf: "{n} of {total}",
  safetyBasis: "The texts are the company's own words, in English only. A " +
    "confirmation records that you read the text and tapped; it is not a " +
    "test, a certificate or proof of understanding. HR and the General " +
    "manager see counts and names; a line manager sees a count only for a " +
    "team of five or more, and no names.",
  safetyNotRead: "Not yet read",
  safetyConfirmedOn: "Confirmed {day}",
  safetyMinutes: "{n} minutes",
  safetyText: "The text",
  safetyToast: "Confirmed. Thank you.",
  safetyReadBtn: "I have read this",
  safetyConfirmedLine: "Confirmed: {counts}",
  safetyColDept: "Department",
  safetyColConfirmed: "Confirmed",
  safetyMissing: "Not yet confirmed: {names}.",
  safetyOpen: "Open this training",
  // ---- table ----
  tableTitle: "Build a staff table",
  tableLede: "Say which people you want, in a sentence. The page builds the " +
    "table and shows the filters it used.",
  tableField: "Which people?",
  tableExamples: "Examples",
  tableNoFilter: "I found no filter in those words. Name a department, a job " +
    "word, a status such as probation, or a date such as \"{example}\".",
  tableFilters: "Filters used",
  tableUnread: "Not read: {words}.",
  tableStatPeople: "People",
  tableNobody: "Nobody matches those filters.",
  tableLabel: "Staff table",
  tableBasis: "Read from: the staff list (names, staff numbers, departments, " +
    "roles, status, joining dates, who each person reports to). Every word " +
    "that became a filter is shown above; a word that did not is listed as " +
    "not read. No pay is read, and nothing you type is kept.",
  // ---- trees ----
  treesTitle: "Which one do I need?",
  treesLede: "Answer a few plain questions. The page names the leave or " +
    "letter that fits and shows the company's own rule for it.",
  treesQuestions: "Questions",
  treesBasis: "The questions are the company's. The answers are read from " +
    "its own leave rules and letter catalogue; nothing here is advice on any " +
    "law.",
  treesAnswers: "Your answers",
  treesBack: "Back",
  treesAgain: "Start again",
  treesAnswer: "Answer",
  treesSource: "Source: {source}",
  // ---- vendors ----
  vendorsTitle: "Outsourced vendors",
  vendorsLede: "The hours each vendor's agreement says against the people " +
    "counted at the door this month, and what is short.",
  vendorsStatVendors: "Vendors",
  vendorsBelow: "Below the agreed share",
  vendorsStatShort: "Hours short",
  vendorsStatProposed: "Proposed to finance",
  vendorsBasis: "Read from: each vendor's agreement as the company entered " +
    "it (people, hours, rate, agreed share) and the check-ins at the " +
    "premises: people and hours, never names. There is no scanner in this " +
    "demo: the code is what a scan at the door would read, and the days " +
    "shown are sample records. A deduction is only a proposal; the agreement " +
    "and finance decide.",
  vendorsAtOrAbove: "At or above the agreed share",
  vendorsMeta: "{service}. {ref}: {people} people, {hours} hours each a " +
    "working day, agreed share {sla} in 100.",
  vendorsCounted: "{checked} of {contracted} agreed hours counted over " +
    "{days} working days: {pct} in 100. {missed} hours short.",
  vendorsCode: "Check-in code this month: {code}",
  vendorsShortDays: "Short days: {name}",
  vendorsColDay: "Day",
  vendorsColPeople: "People counted",
  vendorsColHours: "Hours counted",
  vendorsColShort: "Hours short",
  vendorsPropDraft: "Proposed deduction at the agreed rate: {amount}",
  vendorsPropSent: "Proposed to finance ({hours} hours) at the agreed rate: " +
    "{amount}",
  vendorsSince: "Counted since: {missed} hours short. The figure finance was " +
    "asked about has not changed.",
  vendorsToastPropose: "Proposal sent to finance as a task.",
  vendorsProposeBtn: "Propose to finance",
  vendorsWaiting: "Waiting for finance",
  vendorsToastSigned: "Finance's sign-off recorded.",
  vendorsSignedBtn: "Finance signed it off",
  vendorsToastDeclined: "Finance's decline recorded.",
  vendorsDeclinedBtn: "Finance declined it",
  vendorsSignedPill: "Signed off by finance",
  vendorsDeclinedPill: "Declined by finance",
  vendorsToastCheckin: "Today's check-in recorded.",
  vendorsFieldPeople: "People counted today",
  vendorsFieldHours: "Hours counted today",
  vendorsCheckinBtn: "Record today's check-in",
  // ---- week ----
  weekSentTitle: "{name}: week of {date}",
  weekSentLede: "A week sent on {date}, read now from the records.",
  weekMine: "My week",
  weekStatClocked: "Clocked",
  weekStatDue: "Tasks due",
  weekStatDone: "Done",
  weekStatOpen: "Open",
  weekSentBasis: "The person chose to send this week to you. It is not used " +
    "to rank or score anyone.",
  weekLede: "The time you clocked and the tasks due, day by day. Send it to " +
    "the person who decides your requests instead of writing it out.",
  weekEarlier: "Earlier week",
  weekLater: "Later week",
  weekRange: "{from} to {to}",
  weekToastSent: "Sent to {name}.",
  weekSendBtn: "Send this week to {name}",
  weekSentPill: "Sent {date}",
  weekOpenSent: "Open the sent week",
  weekTeamLabel: "Tasks across the team",
  weekTeamTitle: "Tasks due across the team",
  weekMasked: "Fewer than five people in the team: the count is not shown.",
  weekTeamPeople: "People",
  weekTeamDue: "Due",
  weekTeamLate: "Late",
  weekIncomingLabel: "Weeks sent to you",
  weekIncomingTitle: "Weeks people sent",
  weekBasis: "Read from: the time you clocked and the tasks given to you. " +
    "You choose whether to send a week; only you, the person who decides " +
    "your requests, and HR or the General manager can open one you sent. It " +
    "is never used to rank or score anyone.",
  weekDays: "Days",
  weekColDay: "Day",
  weekOnLeave: "On leave",
  weekClockSpan: "{in} to {out}, {hm}",
  weekNone: "None",
  weekTaskLine: "{title} ({phase})",
  weekPhaseDone: "done",
  weekPhaseLate: "late",
  weekPhaseOpen: "open",
} as const;

declare module "../types" {
  interface EnCatalogParts { swDesk: typeof swDesk }
}
