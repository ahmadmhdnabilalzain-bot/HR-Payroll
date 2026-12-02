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
} as const satisfies Record<string, MessageKey>;

/**
 * The two titles HomeBoard.tsx passes (as keys, which Board looks up),
 * and three English strings IssueRow.tsx still reads. Move the last
 * three to K when IssueRow.tsx is in scope.
 */
export const B = {
  companyTitle: "home.boardCompanyTitle" as MessageKey,
  teamBoardTitle: "home.boardTeamTitle" as MessageKey,
  nudge: "Nudge HR",
  nudged: "Nudge sent to {name}, {role}: {what}",
  hrFixingRow: "HR is fixing: {name}, since {date}.",
};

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
