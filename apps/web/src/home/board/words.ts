import { createT, hasMessage, type MessageKey, type Vars }
  from "../../i18n/t";
import type { Lang } from "../../i18n/types";
import { loadPrefs } from "../../lib/prefs";
import type { PayStage } from "../payStage";
import type { TileStatus } from "./tiles";

/** The language the user chose (English until they choose). */
export function lang(): Lang {
  return loadPrefs().lang ?? "en";
}

/** A board word in the chosen language, with its values put in. */
export function tr(key: MessageKey, vars: Vars = {}): string {
  return createT(lang())(key, vars);
}

/** A board word in the named language (for callers that pass one). */
export function trIn(language: Lang, key: MessageKey,
  vars: Vars = {}): string {
  return createT(language)(key, vars);
}

/** "{name} is {what}" with the values put in. A message key is looked
 * up first, so a line passed as a key follows the chosen language. */
export function fill(text: string,
  v: Record<string, string | number | undefined>)
  : string {
  const base = hasMessage(text) ? tr(text) : text;
  return base.replace(/\{(\w+)\}/g, (m, k: string) =>
    v[k] === undefined ? m : String(v[k]));
}

/** The word a record gives for an id, or undefined when it has none. */
export function word(map: Record<string, MessageKey>, id: string):
  string | undefined {
  const key: MessageKey | undefined = map[id];
  return key === undefined ? undefined : tr(key);
}

/** The message keys of the Home priority board (see en/home.ts). */
export const K = {
  boardTitle: "home.boardTitle",
  boardCompanyTitle: "home.boardCompanyTitle",
  boardTeamTitle: "home.boardTeamTitle",
  boardLede: "home.boardLede",
  needsToday: "home.boardNeedsToday",
  needsNone: "home.boardNeedsNone",
  todayWord: "home.boardTodayWord",
  inDays: "home.boardInDays",
  agoDays: "home.boardAgoDays",
  nobody: "home.boardNobody",
  expired: "home.boardExpired",
  daysLeft: "home.daysLeft",
  years: "home.boardYears",
  tileLabel: "home.boardTileLabel",
  statusAction: "home.boardStatusAction",
  statusWatch: "home.boardStatusWatch",
  statusOk: "home.boardStatusOk",
  atWorkSince: "home.boardAtWorkSince",
  noAttendance: "home.boardNoAttendance",
  today: "home.boardToday",
  ofAtWork: "home.boardOfAtWork",
  everyoneIn: "home.boardEveryoneIn",
  personIs: "home.boardPersonIs",
  todaySplit: "home.boardTodaySplit",
  shiftLine: "home.boardShiftLine",
  openToday: "home.boardOpenToday",
  documents: "home.boardDocuments",
  in60: "home.boardIn60",
  dueBy60: "home.boardDueBy60",
  noneExpiring: "home.boardNoneExpiring",
  docWorst: "home.boardDocWorst",
  buckets: "home.boardBuckets",
  openDocuments: "home.boardOpenDocuments",
  insurance: "home.boardInsurance",
  toSort: "home.boardToSort",
  allCovered: "home.boardAllCovered",
  coverLapsed: "home.boardCoverLapsed",
  cardPending: "home.boardCardPending",
  lapsedLine: "home.boardLapsedLine",
  renewsLine: "home.boardRenewsLine",
  openInsurance: "home.boardOpenInsurance",
  government: "home.boardGovernment",
  openItems: "home.boardOpenItems",
  noneOpen: "home.boardNoneOpen",
  caseWorst: "home.boardCaseWorst",
  nothingNext: "home.boardNothingNext",
  govSplit: "home.boardGovSplit",
  incidentsLine: "home.boardIncidentsLine",
  openVisas: "home.boardOpenVisas",
  requests: "home.boardRequests",
  waitingHr: "home.boardWaitingHr",
  noneWaiting: "home.boardNoneWaiting",
  waitedWorst: "home.boardWaitedWorst",
  target: "home.boardTarget",
  openRequests: "home.boardOpenRequests",
  letters: "home.boardLetters",
  toSign: "home.boardToSign",
  noneToSign: "home.boardNoneToSign",
  letterWorst: "home.boardLetterWorst",
  letterSplit: "home.boardLetterSplit",
  signsLine: "home.boardSignsLine",
  openLetters: "home.boardOpenLetters",
  reviews: "home.boardReviews",
  toCome: "home.boardToCome",
  noCycle: "home.boardNoCycle",
  cycleWorst: "home.boardCycleWorst",
  noProbation: "home.boardNoProbation",
  probationLine: "home.boardProbationLine",
  managersLine: "home.boardManagersLine",
  openReviews: "home.boardOpenReviews",
  kpis: "home.boardKpis",
  atRisk: "home.boardAtRisk",
  allOnTrack: "home.boardAllOnTrack",
  kpiWorst: "home.boardKpiWorst",
  kpiSplit: "home.boardKpiSplit",
  openGoals: "home.boardOpenGoals",
  hiring: "home.boardHiring",
  openPositions: "home.boardOpenPositions",
  noHiringWait: "home.boardNoHiringWait",
  hiringWorst: "home.boardHiringWorst",
  hiringSplit: "home.boardHiringSplit",
  openHiring: "home.boardOpenHiring",
  leave: "home.boardLeave",
  toDecide: "home.boardToDecide",
  noLeaveWaits: "home.boardNoLeaveWaits",
  leaveWorst: "home.boardLeaveWorst",
  outWeek: "home.boardOutWeek",
  outNext: "home.boardOutNext",
  openLeave: "home.boardOpenLeave",
  moments: "home.boardMoments",
  thisWeek: "home.boardThisWeek",
  noMoments: "home.boardNoMoments",
  momentLine: "home.boardMomentLine",
  nextAnniversary: "home.boardNextAnniversary",
  openPeople: "home.boardOpenPeople",
  compliance: "home.boardCompliance",
  areasToCheck: "home.boardAreasToCheck",
  nothingToCheck: "home.boardNothingToCheck",
  stopPay: "home.boardStopPay",
  openCompliance: "home.boardOpenCompliance",
  decisions: "home.boardDecisions",
  waitYou: "home.boardWaitYou",
  noDecisions: "home.boardNoDecisions",
  openDecisions: "home.boardOpenDecisions",
  team: "home.boardTeam",
  everyTeamIn: "home.boardEveryTeamIn",
  teamWorst: "home.boardTeamWorst",
  openTeam: "home.boardOpenTeam",
  payrun: "home.boardPayrun",
  stopPayUnit: "home.boardStopPayUnit",
  signedOffFile: "home.boardSignedOffFile",
  hrFixing: "home.boardHrFixing",
  hrHandling: "home.boardHrHandling",
  paysLine: "home.boardPaysLine",
  openPayrun: "home.boardOpenPayrun",
  budget: "home.boardBudget",
  vacantOf: "home.boardVacantOf",
  budgetAsks: "home.boardBudgetAsks",
  filledLine: "home.boardFilledLine",
  leftLine: "home.boardLeftLine",
  openBudget: "home.boardOpenBudget",
  myTeam: "home.boardMyTeam",
  myRequests: "home.boardMyRequests",
  myLeaveWorst: "home.boardMyLeaveWorst",
  myReviews: "home.boardMyReviews",
  toFinish: "home.boardToFinish",
  renewalsStarted: "home.boardRenewalsStarted",
  readyToRate: "home.boardReadyToRate",
  noReviewsDue: "home.boardNoReviewsDue",
  myReviewWorst: "home.boardMyReviewWorst",
  myOvertime: "home.boardMyOvertime",
  overtimeWorst: "home.boardOvertimeWorst",
  overtimeSplit: "home.boardOvertimeSplit",
  noOvertime: "home.boardNoOvertime",
  openOvertime: "home.boardOpenOvertime",
  myCheckins: "home.boardMyCheckins",
  checkinsUnit: "home.boardCheckinsUnit",
  checkinsWorst: "home.boardCheckinsWorst",
  noCheckins: "home.boardNoCheckins",
  openCheckins: "home.boardOpenCheckins",
  myPurchase: "home.boardMyPurchase",
  signOff: "home.boardSignOff",
  purchaseWorst: "home.boardPurchaseWorst",
  orderWorst: "home.boardOrderWorst",
  purchaseSplit: "home.boardPurchaseSplit",
  noPurchase: "home.boardNoPurchase",
  openPurchase: "home.boardOpenPurchase",
  rateNow: "home.boardRateNow",
  reviewsWaitingOn: "home.boardReviewsWaitingOn",
  ofIn: "home.boardOfIn",
} as const satisfies Record<string, MessageKey>;

/**
 * The two titles HomeBoard.tsx passes (as keys, which Board looks up),
 * and three English strings IssueRow.tsx still reads. Move the last
 * three to K when IssueRow.tsx is in scope.
 */
/** The words of the Home priority board kept in English on the
 * base screens (wordsFor in words-ar.ts reads them). */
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
  dueBy60: "expired, or due in 60 days",
  noneExpiring: "Nothing expires in the next 60 days",
  docWorst: "{name}: {kind}, {when}",
  buckets: "Expired {e} · Next 30 days {a} · 31 to 60 days {b}",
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


/** "1 day", "8 days". */
export const plural = (n: number, one: string, many: string): string =>
  `${String(n)} ${n === 1 ? one : many}`;

/** The status words: a word and a shape, never colour alone. */
export const STATUS_WORD: Record<TileStatus, string> = {
  action: "Needs action", watch: "Watch", ok: "OK" };


export const STATUS_KEY: Record<TileStatus, MessageKey> = {
  action: "home.boardStatusAction",
  watch: "home.boardStatusWatch",
  ok: "home.boardStatusOk",
};

export const DAY_KEY: Record<string, MessageKey> = {
  present: "home.boardDayPresent",
  late: "home.boardDayLate",
  leave: "home.boardDayLeave",
  "absent-unpaid": "home.boardDayAway",
  "no-record": "home.boardDayNoRecord",
};

export const KIND_KEY: Record<string, MessageKey> = {
  "bank-details": "home.boardKindBankDetails",
  letter: "home.boardKindLetter",
  "air-ticket": "home.boardKindAirTicket",
  "profile-change": "home.boardKindProfile",
  "salary-advance": "home.boardKindAdvance",
  other: "home.boardKindOther",
};

export const LETTER_KEY: Record<string, MessageKey> = {
  "salary-certificate": "home.boardLetterSalary",
  noc: "home.boardLetterNoc",
  experience: "home.boardLetterExperience",
};

export const MOMENT_KEY: Record<string, MessageKey> = {
  birthday: "home.boardMomentBirthday",
  anniversary: "home.boardMomentAnniversary",
  joined: "home.boardMomentJoined",
  "probation-end": "home.boardMomentProbation",
};

export const PHASE_KEY: Record<string, MessageKey> = {
  "bank-details": "home.boardPhaseBank",
  approve: "home.boardPhaseApprove",
  file: "home.boardPhaseFile",
  declined: "home.boardPhaseDeclined",
};

export const STAGE_KEY: Record<PayStage, MessageKey> = {
  signed: "home.boardStageSigned",
  issued: "home.boardStageIssued",
  paid: "home.boardStagePaid",
};

const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"];
const MONTHS_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

/** "5 Jan", or "5 Jan 2027" outside 2026; the month in the chosen tongue. */
export const day = (iso: string): string => {
  const [y, m, d] = iso.split("-").map(Number);
  const months = lang() === "ar" ? MONTHS_AR : MONTHS_EN;
  const month = months[(m ?? 1) - 1];
  return y === 2026 ? `${d} ${month}` : `${d} ${month} ${y}`;
};
