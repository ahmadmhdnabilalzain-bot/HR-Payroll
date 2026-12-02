import type { TileStatus } from "./tiles";

/** "{name} is {what}" with the values put in. */
export function fill(text: string,
  v: Record<string, string | number | undefined>)
  : string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) =>
    v[k] === undefined ? m : String(v[k]));
}

/** "1 day", "8 days". */
export const plural = (n: number, one: string, many: string): string =>
  `${String(n)} ${n === 1 ? one : many}`;

/** The status words: a word and a shape, never colour alone. */
export const STATUS_WORD: Record<TileStatus, string> = {
  action: "Needs action", watch: "Watch", ok: "OK" };

/** The words of the Home priority board (English; Arabic hidden). */
export const B = {
  boardTitle: "Priorities",
  companyTitle: "Company status",
  teamBoardTitle: "My team",
  boardLede: "Ordered by urgency: overdue and expired first.",
  needsToday: "Needs you today",
  needsNone: "Nothing needs you today.",
  todayWord: "today",
  inDays: "in {n}",
  agoDays: "{n} ago",
  nobody: "nobody",
  expired: "expired",

  today: "Today",
  ofAtWork: "of {n} at work",
  ofIn: "of {n} in",
  everyoneIn: "Everyone is in",
  personIs: "{name}: {what}",
  dayWord: { present: "at work", late: "late", leave: "on leave",
    "absent-unpaid": "away, unpaid day",
    "no-record": "no record today" } as Record<string, string>,
  todaySplit: "{late} late · {leave} on leave · {away} away",
  shiftLine: "{label}, {hours}: {n}",
  openToday: "Open attendance today",

  documents: "Expiring documents",
  in60: "in the next 60 days",
  noneExpiring: "Nothing expires in the next 60 days",
  docWorst: "{name}: {kind}, {when}",
  buckets: "Expired {e} · 30 days: {a} · 60 days: {b} · " +
    "90 days: {c}",
  openDocuments: "Open documents expiring",

  insurance: "Medical insurance",
  toSort: "to sort out",
  allCovered: "Everyone employed is covered",
  coverLapsed: "cover has lapsed",
  cardPending: "card not issued yet",
  lapsedLine: "Lapsed cover: {n}",
  renewsLine: "Policy renews {date}, {when}",
  openInsurance: "Open health insurance",

  government: "Government cases",
  openItems: "open",
  noneOpen: "No government case is open",
  caseWorst: "{name}: {kind}, next {next}",
  nothingNext: "nothing booked",
  govSplit: "Visa and ID cases: {cases} · Unemployment insurance to " +
    "register: {iloe}",
  incidentsLine: "Safety incidents open: {n}",
  openVisas: "Open visas and cases",

  requests: "Staff requests",
  waitingHr: "waiting for HR",
  noneWaiting: "No staff request is waiting",
  waitedWorst: "{name}: {what}, waiting {n}",
  target: "Our working rule: answer within {n} days",
  kind: { "bank-details": "Bank details", letter: "Letters",
    "air-ticket": "Air tickets", "profile-change": "Profile changes",
    "salary-advance": "Salary advances", other: "Questions and other" } as
    Record<string, string>,
  openRequests: "Open staff requests",

  letters: "Letters to sign",
  toSign: "not yet issued",
  noneToSign: "No letter waits",
  letterWorst: "{kind} for {name}, {n} since asked",
  letterKind: { "salary-certificate": "Salary certificate",
    noc: "No-objection letter", experience: "Experience letter" } as
    Record<string, string>,
  letterSplit: "Drafts {drafts} · Waiting to sign {pending}",
  signsLine: "Signed by {name}",
  openLetters: "Open letters",

  reviews: "Probation and reviews",
  toCome: "to come",
  noCycle: "No review cycle is open",
  cycleWorst: "{name}: {n} of {total} self reviews by {date}",
  noProbation: "Nobody on probation waits for a decision",
  probationLine: "Probation: {name} ends {date}",
  managersLine: "Manager reviews by {date}",
  openReviews: "Open appraisals",

  kpis: "KPIs and goals",
  atRisk: "goals at risk",
  allOnTrack: "Every goal is on track",
  kpiWorst: "{dept}: {n} of {total} goals at risk",
  kpiSplit: "On track {track} · At risk {risk} · Done {done}",
  openGoals: "Open goals",

  hiring: "Hiring",
  openPositions: "open positions",
  noHiringWait: "No hiring request waits for you",
  hiringWorst: "{title}, {dept}: waits for you",
  hiringSplit: "With HR {hr} · For sign-off {gm} · On hold {hold}",
  openHiring: "Open hiring requests",

  leave: "Leave",
  toDecide: "to decide",
  noLeaveWaits: "No leave request waits",
  leaveWorst: "{name}: {from} to {to}, with {who}",
  outWeek: "Out this week: {names}",
  outNext: "Out next week: {names}",
  openLeave: "Open leave requests",

  moments: "Birthdays and anniversaries",
  thisWeek: "this week",
  noMoments: "Nothing this week",
  momentLine: "{name}: {what}, {date}",
  momentKind: { birthday: "birthday", anniversary: "work anniversary",
    joined: "first day", "probation-end": "probation ends" } as
    Record<string, string>,
  nextAnniversary: "Next work anniversary: {name}, {years}, {date}",
  openPeople: "Open everyone",

  compliance: "Checks and dates",
  areasToCheck: "areas to check",
  nothingToCheck: "Nothing waits",
  stopPay: "{blocking} stop pay, {review} to check",
  openCompliance: "Open checks and dates",

  decisions: "Decisions",
  waitYou: "wait for you",
  noDecisions: "No decision waits for you",
  openDecisions: "Go to the decisions",

  team: "Team today",
  everyTeamIn: "Every team is in",
  teamWorst: "{name}: {in} of {total} in",
  openTeam: "Open attendance today",

  payrun: "{month} pay run",
  stopPayUnit: "stop pay",
  phase: { "bank-details": "Bank details hold the run",
    approve: "Ready for sign-off", file: "Signed off: the salary file " +
      "is next", declined: "Sent back to HR" } as Record<string, string>,
  hrFixing: "HR is fixing bank details for {names}, since {date}. " +
    "Next step: nudge HR.",
  hrFixingRow: "HR is fixing: {name}, since {date}.",
  nudge: "Nudge HR",
  nudged: "Nudge sent to {name}, {role}: {what}",
  hrHandling: "HR is handling {n}: {docs} documents expiring, {gov} " +
    "government cases, {found} anomaly checks",
  paysLine: "Pays {date}, {when}",
  openPayrun: "Open the pay run",

  budget: "Budget and headcount",
  vacantOf: "vacant of {n} seats",
  budgetAsks: "{n} to sign off",
  filledLine: "{filled} of {total} seats filled",
  leftLine: "Left in the hiring budget: {amount}",
  openBudget: "Open hiring budget",

  myTeam: "My team today",
  myRequests: "My team's requests",
  myLeaveWorst: "{name}: {from} to {to}",
  myReviews: "Reviews due",
  renewalsStarted: "Renewals started {n}",
  rateNow: "to rate now",
  reviewsWaitingOn: "{n} waiting on the employee's self review",
  noReviewsDue: "No review is due",
  myReviewWorst: "{name}: manager reviews by {date}",
  myOvertime: "Overtime to decide",
  overtimeWorst: "{name}: {n} to decide",
  overtimeSplit: "Claims {claims} · Crew requests {crew}",
  noOvertime: "No overtime waits for you",
  openOvertime: "Open overtime",
  myCheckins: "Check-ins",
  checkinsUnit: "key results to check in",
  checkinsWorst: "{title}: at risk or due a check-in",
  noCheckins: "Every key result is on track",
  openCheckins: "Open check-ins",
  myPurchase: "Purchases to sign off",
  signOff: "to sign off",
  purchaseWorst: "{number}: {title}",
  orderWorst: "Order {number}",
  purchaseSplit: "Requisitions {reqs} · Orders and bills {orders}",
  noPurchase: "Nothing in purchasing waits for you",
  openPurchase: "Open purchasing",
};
