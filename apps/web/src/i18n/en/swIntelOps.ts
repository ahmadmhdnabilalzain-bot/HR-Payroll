/** Arabic sweep: texts moved out of components (swIntelOps). */
export const swIntelOps = {
  // ---- shared ----
  insightTitle: "Insight and operations",
  homeLabel: "Home",
  cmnDate: "Date",
  cmnFrom: "From",
  cmnTo: "To",
  cmnRemove: "Remove",
  cmnClear: "Clear",
  cmnDecline: "Decline",
  cmnItem: "Item",
  cmnSize: "Size",
  cmnNoDates: "No dates entered.",
  cmnNoneYet: "None yet.",
  cmnReason: "Reason, if you decline",
  cmnDeclined: "Declined: {reason}",
  cmnDeclineTitle: "Decline this review prompt",
  cmnReviewBooked: "Review booked as a task.",
  cmnPromptDeclined: "Prompt declined.",
  cmnWhereRead: "Where you read it",
  cmnRange: "{from} to {to}",
  cmnIssued: "Issued",
  ramadanDates: "Ramadan dates",
  prayerWindow: "Friday prayer window",
  // ---- ui ----
  uiNotAvailable: "Not available",
  uiNaLede: "It may have been removed, or it is not yours to open.",
  uiGoHome: "Go to Home",
  uiNotOnTitle: "{title} is not on for your company",
  uiOpenSwitches: "Open the switches",
  uiHrSwitches: "HR switches modules on in Setup.",
  uiCalendarWarnings: "Calendar warnings",
  // ---- IntelView ----
  ivLoading: "Loading",
  ivThisPage: "This page",
  // ---- Front ----
  frontLede: "Prompts from the company's own records, and the field " +
    "tools it has switched on. Each shows what it read; none decides " +
    "for you.",
  frontNone: "Nothing here is on for your seat.",
  frontJobBusFactor: "Who alone holds a skill, a sign-off or a system " +
    "right, and a cross-training plan to book.",
  frontJobSkills: "Skills you confirm yourself, and short internal " +
    "projects offered with your consent.",
  frontJobRamp: "A new hire's first weeks against how past hires went. " +
    "No score.",
  frontJobOneOnOne: "A private brief before a one-to-one, and a shared " +
    "agenda.",
  frontJobCreep: "A prompt to review a role when the work no longer " +
    "matches the profile.",
  frontJobContractors: "Signals to review when a contractor's " +
    "arrangement looks like employment.",
  frontJobClash: "Holiday, Ramadan, Friday prayer and leave warnings " +
    "for any date.",
  frontJobHousing: "Accommodation units, beds, leases and move-in and " +
    "move-out steps.",
  frontJobPpe: "Kit and uniform issued, stock, and reorders before " +
    "expiry.",
  frontJobRollCall: "Who is safe and who needs help, answered by each " +
    "person.",
  // ---- BusFactorPage ----
  bfTitle: "Bus-factor",
  bfLede: "Who alone holds a skill, a sign-off or a system right, so " +
    "you can train a second person before it matters. The list is " +
    "about the capability, not about anyone's worth.",
  bfKindAll: "All",
  bfKindApproval: "Sign-offs",
  bfKindAccess: "System rights",
  bfKindSkill: "Skills",
  bfKindProject: "Projects",
  bfKindRole: "Roles",
  bfLevelNone: "No one covering",
  bfLevelSingle: "One person",
  bfLevelThin: "Two people",
  bfStripOneOrNone: "One person or none",
  bfStripBooked: "Plans booked",
  bfStripWaiting: "Waiting for a plan",
  bfShow: "Show",
  bfListLabel: "Single points of failure",
  bfBookedToast: "Cross-training booked as a task.",
  bfDeclined: "Plan declined.",
  bfDeclineTitle: "Decline this cross-training plan",
  bfEmpty: "Nothing to show for this view.",
  bfBasis: "Read from: role profiles, the who-signs table and its " +
    "delegates, the access list, the skill matrix and open tasks. " +
    "Anyone on booked leave today does not count as covering. No " +
    "message or document content is read, and no person is scored.",
  bfNobody: "Nobody holds it now.",
  bfHeldBy: "Held by {names}.",
  bfPlanBooked: "Plan booked as a task.",
  bfPlanBookedDone: "Plan booked as a task (done).",
  bfProposed: "Proposed: {title}, for {name}, due {due}.",
  bfBookBtn: "Book the plan",
  bfNoPlan: "No plan can be drafted: no one is free to train.",
  // ---- ClashPage ----
  clashKindMeeting: "Meeting",
  clashKindShift: "Shift",
  clashKindDeadline: "Deadline",
  clashKindDrill: "Drill",
  clashTitle: "Calendar check",
  clashLede: "Before you set a meeting, a shift or a deadline, see " +
    "whether it meets a public holiday, Ramadan hours, the Friday " +
    "prayer window or booked leave.",
  clashStripHolidays: "Holiday dates entered",
  clashNone: "none",
  clashNotSet: "not set",
  clashTry: "Try a date",
  clashWhat: "What is it",
  clashStarts: "Starts",
  clashEnds: "Ends",
  clashPeople: "People involved",
  clashPick: "Pick a date to check it.",
  clashNothing: "Nothing in the company's calendar clashes with this " +
    "date. That is only what has been entered: the check does not " +
    "guess.",
  clashSetup: "Setup",
  clashBasis: "Read from: the holiday dates, Ramadan dates and prayer " +
    "window your company entered in {setup}, and booked leave in Time " +
    "off. No foreign calendar and no profile of anyone is used.",
  // ---- ContractorsPage ----
  ctTitle: "Contractor signals",
  ctLede: "Signs in a contractor's arrangement that HR and legal may " +
    "want to look at. These are facts from your own records, shown " +
    "with where each came from. They are not a finding.",
  ctContractors: "Contractors",
  ctStripWith: "With {n} or more signals",
  ctStripBooked: "Reviews booked",
  ctNone: "No contractors.",
  ctBasis: "Read from: the contractor records, invoices and clauses " +
    "the company holds. Whether an arrangement is employment is a " +
    "legal question this page does not answer; the UAE rules for it " +
    "are marked \"not found, needs reading\" in the legal register " +
    "(L15). Contractors are kept apart from the payroll roster and " +
    "from headcount.",
  ctPill: "{n} of {of} signals",
  ctMeta: "{work}. Since {since} ({months} months).",
  ctNoSignals: "No signals found.",
  ctCaption: "Invoices of {name}",
  ctColMonth: "Month",
  ctColInvoice: "Invoice",
  ctBooked: "Review booked for HR and legal.",
  ctTaskTitle: "Review the arrangement of {name}",
  ctTaskNote: "{n} signals to review: {list}.",
  ctPromptBtn: "Prompt for review",
  // ---- CreepPage ----
  crTitle: "Role review prompts",
  crLede: "When the work a person was given no longer matches their " +
    "role profile, here is a prompt to look at the role or the " +
    "grade. It never changes either.",
  crStripPrompts: "Prompts to look at",
  crStripChecked: "People checked",
  crStripAt: "Prompt at",
  crStripAtValue: "{items} items, {pct}%",
  crNone: "No one is above the threshold.",
  crBelow: "Below the threshold",
  crBelowNote: "Shown so the numbers can be checked. None of these " +
    "is a prompt.",
  crPersonRole: "{name}, {role}",
  crOutsideMeta: "{out} of {all} tasks outside the profile",
  crBasis: "Read from: tasks given in the last 60 days and the next " +
    "30, and each person's role profile (responsibilities, purpose " +
    "and KPIs). A task matches by shared words. Nothing is written " +
    "to a grade, and the people checked are told nothing by this page.",
  crPill: "{pct}% outside the profile",
  crRoleGrade: "{role}. {grade}.",
  crMismatch: "{out} of {all} tasks do not match the profile:",
  crTaskDue: "{title}, due {due}",
  crTaskDueHigher: "{title}, due {due} (looks like {role} work)",
  crBooked: "A review is booked.",
  crTaskTitle: "Review the role of {name}",
  crBookBtn: "Book a review",
  // ---- HousingPage ----
  hsTitle: "Housing and beds",
  hsLede: "Where staff sleep, which beds are open, and the lease and " +
    "utility dates that need renewing.",
  hsStripBeds: "Beds",
  hsStripOpen: "Open beds",
  hsStripWaiting: "Waiting for a bed",
  hsStripOver: "Rooms over the limit",
  hsUnits: "Accommodation units",
  hsBasisNoLimit: "No municipal limit has been entered, so no room " +
    "is checked against one. Enter the number and where you read it " +
    "in Setup.",
  hsBasisLimit: "Rooms are checked against {n} people per room, as " +
    "entered by the company (source: {source}). It is a warning, " +
    "not a ruling.",
  hsBasisTail: "Lease and utility dates also appear in Documents " +
    "expiring while this module is on.",
  hsIncoming: "Incoming hires",
  hsStarts: "Starts {date}, site: {site}",
  hsNoBed: "No open bed.",
  hsNearestSame: "Nearest open bed: {unit}, {room} (same site).",
  hsNearestFar: "Nearest open bed: {unit}, {room} ({km} km from " +
    "their site).",
  hsAssignBtn: "Assign this bed",
  hsAssigned: "{name} assigned to a bed.",
  hsBedsOpen: "{open} of {beds} beds open",
  hsUnitMeta: "{site}. Lease ends {ends} (in {days} days). {kind} " +
    "due {due}. Rent each month:",
  hsOverLimit: "{room} has {n} people, over the limit your company " +
    "entered.",
  hsTaskNote: "Booked from Housing and beds.",
  hsStepBooked: "Checklist booked as a task.",
  hsOpen: "open",
  hsBookMoveIn: "Book move-in",
  hsMoveInBooked: "Move-in booked",
  hsMoveOut: "Move out",
  hsMoveOutBooked: "Move-out booked",
  // ---- OneOnOnePage ----
  ooTitle: "1-on-1",
  ooLede: "Prepare for a one-to-one from the records already in the " +
    "app, and keep one agenda both of you can see.",
  ooTeam: "Your team",
  ooNoDateShort: "No date set",
  ooNext: "Next: {date}",
  ooNextAt: "Next: {date} at {time}",
  ooPrepare: "Prepare the brief",
  ooBasis: "Read from: goals and key results, tasks, leave, " +
    "recognition notes and last meeting's open questions in this " +
    "app. The brief and the manager's private notes are the " +
    "manager's alone: the person sees the shared agenda, the date " +
    "and the actions agreed. Nothing is read from Slack or Jira, " +
    "and nothing is recorded.",
  ooHeldTitle: "Meetings held",
  ooHeldNote: "HR sees that a meeting took place, never what was " +
    "said.",
  ooHeldRow: "{manager} with {employee}",
  ooWithManager: "With your manager",
  ooManagerNoDate: "Your manager has not set a date yet.",
  ooAgendaAdded: "Added to the agenda.",
  ooNoDate: "No date set.",
  ooNextMeeting: "Next one-to-one: {date}, {manager} and {employee}.",
  ooNextMeetingAt: "Next one-to-one: {date} at {time}, {manager} " +
    "and {employee}.",
  ooAgenda: "Agenda (shared)",
  ooAgendaAria: "Shared agenda",
  ooOpenLast: "Open from last time",
  ooAddedBy: "added by {name}",
  ooAgendaEmpty: "Nothing on the agenda yet.",
  ooAddTopicLabel: "Add a topic to the agenda",
  ooAddTopicBtn: "Add topic",
  ooActions: "Actions agreed",
  ooActionMeta: "{owner}, due {due}",
  ooActionMetaDone: "{owner}, due {due}, done",
  ooBriefTitle: "1-on-1 with {name}",
  ooBriefLede: "Your private brief from the app's own records. The " +
    "person sees the date, the shared agenda and the actions you " +
    "agree: nothing else on this page.",
  ooTime: "Time",
  ooSaveDate: "Save date",
  ooDateSaved: "Date saved. The person can see it.",
  ooBriefHead: "Brief (private to you)",
  ooGoals: "Goals and key results",
  ooGoalLine: "{title}: {progress}, {status}",
  ooKrLine: "{title}: {status}, last check-in {days} days ago",
  ooNoGoals: "No goals set.",
  ooTasks: "Tasks",
  ooTasksOpen: "{n} open.",
  ooSlipped: "Slipped: {title}, was due {due}",
  ooDueSoon: "Due soon: {title}, {due}",
  ooLeave: "Leave and requests",
  ooLeaveNoBalance: "No leave balance on file.",
  ooLeaveAvailable: "{n} days of annual leave available.",
  ooLeaveNone: "No leave booked ahead.",
  ooLeaveNext: "Next booked leave from {date}.",
  ooLeaveWaiting: "{n} leave request(s) waiting for an answer.",
  ooRecognition: "Recognition notes",
  ooRecognitionFrom: "{from}, {on}",
  ooNoneRecorded: "None recorded.",
  ooLastMeeting: "From the last meeting",
  ooNoEarlier: "No earlier meeting recorded.",
  ooHeldOn: "Held {date}.",
  ooStillOpen: "Still open: {question}",
  ooReadFrom: "Read from: {list}.",
  ooNotes: "Your private notes",
  ooNotesNote: "Only you can read these. They are not on the shared " +
    "agenda, not in an export and not in the audit trail.",
  ooNotesAria: "Private notes",
  ooAddNote: "Add a private note",
  ooSaveNote: "Save private note",
  ooNoteSaved: "Private note saved.",
  ooSharedWith: "Shared with {name}",
  ooActionLabel: "An action you agreed",
  ooFor: "For",
  ooMe: "Me",
  ooDue: "Due",
  ooTaskNote: "Agreed in a one-to-one with {name}.",
  ooActionBooked: "Action booked as a task.",
  ooBookTask: "Book as a task",
  ooMarkHeld: "Mark this meeting as held",
  ooMarkedHeld: "Marked as held. The next one starts a fresh agenda.",
  // ---- Overlays ----
  ovTitle: "Kit and housing dates",
  ovNote: "From the kit and housing modules. They are not papers, so " +
    "they are not counted above.",
  ovKitRow: "{label}, {name}",
  ovRunsOut: "Runs out {date}",
  ovDue: "Due {date}",
  ovTabLabel: "Kit and uniform ({n})",
  ovAria: "Kit not returned",
  ovItem: "{type}, size {size}",
  ovIssued: "Issued {date}. Not returned.",
  ovMarkReturned: "Mark items returned",
  // ---- PpePage ----
  ppeStateHeld: "Held",
  ppeStateExpiring: "Expires soon",
  ppeStateExpired: "Expired",
  ppeStateReturned: "Returned",
  ppeTitleOffice: "Kit and uniform",
  ppeTitleMine: "My kit",
  ppeLede: "Protective kit and uniform that were issued, when each " +
    "runs out, and what has to come back.",
  ppeStripHeld: "Items held",
  ppeStripExpiring: "Expiring within {days} days",
  ppeStripGone: "Not returned by leavers",
  ppeReorders: "Reorders proposed",
  ppeReorderRow: "{count} x {type}, size {size}",
  ppeSoonest: "Soonest runs out {date}",
  ppeReorderBooked: "Reorder booked as a task.",
  ppeReorderTitle: "Reorder {count} x {type} ({size})",
  ppeReorderNote: "Items run out from {date}.",
  ppeReorderBtn: "Book the reorder",
  ppeIssuedAria: "Issued kit",
  ppeNothing: "Nothing issued.",
  ppeBasis: "Read from: the items issued here and the stock list. A " +
    "reorder is proposed {days} days before an item expires (a " +
    "setting). This page records and reminds; it does not say what " +
    "the law requires.",
  ppeItemTitle: "{type}, size {size}",
  ppeNotReturned: "Not returned",
  ppeMetaDone: "{name}. Issued {on}, runs out {exp}.",
  ppeMetaAgo: "{name}. Issued {on}, runs out {exp} ({n} days ago).",
  ppeMetaIn: "{name}. Issued {on}, runs out {exp} (in {n} days).",
  ppeMarkReturned: "Mark as returned",
  ppeReturnedToast: "Item marked as returned.",
  ppeStock: "Stock",
  ppeStockCaption: "Stock on hand against need",
  ppeColOnHand: "On hand",
  ppeColNeeded: "Needed",
  ppeColShort: "Short by",
  ppeIssueHead: "Issue an item",
  ppeTo: "To",
  ppeIssueBtn: "Issue",
  ppeIssuedToast: "Item issued. Stock went down by one.",
  // ---- RampPage ----
  rampTitle: "New-hire progress",
  rampLede: "How a new hire's first weeks compare with how past " +
    "hires in the same department went. It shows where they are, " +
    "not how good they are.",
  rampAria: "New hires",
  rampStarted: "Started {on}, day {day}",
  rampNone: "No new hires in the last year are yours to see.",
  rampBasis: "Read from: tasks done, goals set, training done and " +
    "the joiner checklist in this app, and the onboarding records " +
    "of past hires in the same department. A median needs at least " +
    "three past hires. No attendance, location or message data is " +
    "used.",
  rampNotEnough: "Not enough past hires to compare ({n} so far).",
  rampPast: "Past hires: median day {median}, from {n} hires.",
  rampReachedOn: "Reached on day {days}.",
  rampReachedNoDate: "Reached (the date was not recorded).",
  rampNotYet: "Not yet (day {day}).",
  // ---- RollCallPage ----
  rcTitle: "Roll-call",
  rcLede: "Who is safe and who needs help, answered by each person " +
    "for themselves. Nothing here tracks where anyone is.",
  rcAria: "Roll-calls",
  rcEmpty: "No roll-call has been started.",
  rcBasis: "Each answer is the person's own. People with no answer " +
    "are listed, not located. Push messages, WhatsApp and SMS are " +
    "named seams and are not connected: today the prompt is in the " +
    "app only. This page records answers; it does not tell anyone " +
    "what to do in an emergency.",
  rcAskAria: "Roll-call for you",
  rcAskHead: "Roll-call: {site}.",
  rcAreYouSafe: "Are you safe?",
  rcSafeBtn: "I am safe",
  rcHelpBtn: "I need help",
  rcThanks: "Thank you: marked safe.",
  rcMarkedHelp: "Marked as needing help. Your manager and HR can " +
    "see it.",
  rcStart: "Start a roll-call",
  rcWho: "Who",
  rcEveryone: "Everyone",
  rcStarted: "Roll-call started for {n} people.",
  rcStartFor: "Start for {n} people",
  rcDrill: "Check a drill date first",
  rcGroupTitle: "{title} ({n})",
  rcToldRow: "{name}, told {names}",
  rcThen: "then",
  rcNoOne: "No one.",
  rcStartedClosed: "Started {on} by {by}. Closed.",
  rcStartedOpen: "Started {on} by {by}. Open.",
  rcInGroup: "In the group",
  rcSafe: "Safe",
  rcNeedHelp: "Need help",
  rcNoAnswer: "No answer yet",
  rcEscalated: "Escalated {n} missing answers.",
  rcEscalateBtn: "Escalate {n} with no answer",
  rcTestAdded: "Test answers added for up to five people.",
  rcTestBtn: "Test: simulate 5 answers",
  rcCloseBtn: "Close roll-call",
  rcClosed: "Roll-call closed.",
  // ---- Settings ----
  setLede: "Switch modules on or off, and enter the dates and limits " +
    "your company follows. Nothing here is built in as official.",
  setSectorBank: "Bank",
  setSectorInsurer: "Insurer",
  setSectorSme: "Field business (hospitality, logistics, " +
    "construction, retail)",
  setProfile: "Company profile",
  setSectorLabel: "Sector profile (sets which modules start on)",
  setSectorChanged: "Sector profile changed.",
  setDemoOn: "Demo company: held-back modules are on.",
  setDemoOff: "Real tenant: held-back modules start off.",
  setDemoLabel: "Demo company (holds back nothing; a real tenant " +
    "starts the modules marked gated off)",
  setSwitchedOn: "Switched on.",
  setSwitchedOff: "Switched off.",
  setModules: "Modules",
  setModulesNote: "A module that is off leaves no menu entry, no " +
    "search result and no page. Its data stays and returns when it " +
    "is switched on.",
  setStartsOn: "Starts on for this profile.",
  setStartsOff: "Starts off for this profile.",
  setGated: "Held back for a real tenant (legal register {register}).",
  setRegister: "Legal register {register}.",
  setSeams: "Connector seams, not connected: {list}.",
  setHolidays: "Public holidays your company follows",
  setHolidaysNote: "Enter each official date with where you read it " +
    "(the announcement). Nothing is built in: with no date entered, " +
    "the calendar check says nothing about holidays.",
  setHolidayAdded: "Holiday date entered.",
  setHolidayRemoved: "Holiday date removed.",
  setSource: "Source: {source}",
  setName: "Name",
  setAddDate: "Add date",
  setRamIntro: "The same record Shifts keeps: enter the dates the " +
    "company follows once. The working day is cut by {hours} hours, " +
    "as the rule pack reads it (Cabinet Resolution 1/2022, Art " +
    "15(2)).",
  setRamEntered: "Entered: {from} to {to}.",
  setRamCleared: "Ramadan dates cleared.",
  setRamSaved: "Ramadan dates entered.",
  setSaveDates: "Save dates",
  setPrayerNote: "The company's own setting, in local time. It is " +
    "not shown as an official time: enter what your company follows.",
  setPrayerOn: "Friday prayer check on.",
  setPrayerOff: "Friday prayer check off.",
  setPrayerWarn: "Warn when a Friday item overlaps the window",
  setWindowStarts: "Window starts",
  setWindowEnds: "Window ends",
  setWindowStartSaved: "Window start saved.",
  setWindowEndSaved: "Window end saved.",
  setLimits: "Limits and thresholds",
  setReorderDays: "Reorder kit this many days before it expires",
  setReorderSaved: "Reorder days saved.",
  setCreepItems: "Role review: at least this many items",
  setCreepItemsSaved: "Role review threshold saved.",
  setCreepShare: "Role review: share of work outside the profile " +
    "(percent)",
  setCreepShareSaved: "Role review share saved.",
  setTenure: "Contractor tenure that counts as long (months)",
  setTenureSaved: "Tenure threshold saved.",
  setMunicipal: "Municipal limit on people per room",
  setMunicipalNote: "Enter the number your municipality sets and " +
    "where you read it. With none entered, housing shows no warning.",
  setPerRoom: "People per room, at most",
  setLimitSaved: "Municipal limit saved.",
  setLimitCleared: "Municipal limit cleared.",
  setSaveLimit: "Save limit",
  // ---- SkillsPage ----
  skStateSuggested: "Suggested from your records",
  skStateConfirmed: "Confirmed",
  skStateEdited: "Edited by you",
  skStateTyped: "Added by you",
  skStatusNone: "Not asked",
  skStatusAsked: "Asked, waiting",
  skStatusYes: "Said yes",
  skStatusUnavailable: "Not available for this one",
  skTitleOffice: "Skills and gigs",
  skTitleMine: "My skills",
  skLede: "Skills come from your own records as suggestions. You " +
    "confirm, change or remove each one, and you choose whether " +
    "others can use them for short internal projects.",
  skBasis: "Read from: the skill matrix (years in {employer}), " +
    "training done and your own goals. Nothing is taken from " +
    "outside the app, and nothing about health, religion, " +
    "nationality or union is ever derived. Withdraw your consent " +
    "at any time and your skills leave every match.",
  skYours: "Your skills",
  skOptLabel: "Let managers and HR use my confirmed skills to " +
    "suggest me for short internal projects",
  skOptIn: "You opted in: your confirmed skills can be matched.",
  skOptOut: "You opted out: your skills leave every match.",
  skLevelOf: "Level {level} of 4. {source}.",
  skConfirm: "Confirm",
  skConfirmed: "Skill confirmed.",
  skLevelFor: "Level of {name}",
  skLevelN: "Level {n}",
  skLevelChanged: "Level changed.",
  skRemoved: "Skill removed.",
  skNone: "No skills yet.",
  skAddLabel: "Add a skill of your own",
  skAddBtn: "Add skill",
  skAdded: "Skill added.",
  skAsks: "Asks for you",
  skAskRow: "{name} asks for {days} days between {from} and {to}.",
  skYesBtn: "Yes, I can",
  skSaidYes: "You said yes.",
  skNotNow: "Not this time",
  skAnswerSent: "Answer sent.",
  skWho: "Who has a skill",
  skSkill: "Skill",
  skHoldersAria: "People with this skill",
  skHolderLine: "Level {level} of 4, confirmed by them.",
  skNoHolders: "No one who has opted in has confirmed this skill. " +
    "{a} of {b} have not opted in.",
  skGigs: "Internal gigs",
  skGigsNote: "A short project that needs a few days of someone's " +
    "time. The list shows only people who opted in, whose confirmed " +
    "skills fit and who are free in the window.",
  skProject: "Project",
  skNeeds: "Skills it needs",
  skDays: "Days of work",
  skPostBtn: "Post the gig",
  skPosted: "Gig posted.",
  skGigsAria: "Gigs",
  skNoGigs: "No gigs posted.",
  skGigPill: "{from} to {to}, {days} days",
  skNeedsLine: "Needs: {list}.",
  skSuggestedFor: "Suggested for {title}",
  skFits: "fits {fit} of {total}: {matched}",
  skAskBtn: "Ask {name}",
  skRequestSent: "Request sent.",
  skNoFit: "No one who opted in fits yet.",
} as const;

declare module "../types" {
  interface EnCatalogParts { swIntelOps: typeof swIntelOps }
}
