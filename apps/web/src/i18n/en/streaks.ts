/**
 * Attendance streaks and badges. Shown only when the company switch is
 * on (off by default). Nothing here mentions pay, and the words for a
 * day not on time are kept out of the gamification on purpose.
 */
export const streaks = {
  setupLede: "Both switches are off by default. Nothing shows on any " +
    "attendance page until HR or the General manager turns one on.",
  setupTitle: "Attendance streaks",
  streakSwitch: "Attendance streaks and badges",
  streakWhat: "Shows each person their own on-time streak and badges on " +
    "their attendance page. It does not change any figure in the " +
    "attendance record.",
  boardSwitch: "Team leaderboard",
  boardWhat: "Ranks the team by current on-time streak. Only people " +
    "with a streak of one day or more are listed. Off by default; it " +
    "needs the streaks switch on.",
  boardNeeds: "Turn on attendance streaks and badges first.",
  on: "On",
  off: "Off",
  readOnly: "You can read this page. HR or the General manager changes it.",
  block: "On-time streak",
  current: "Current streak",
  currentHint: "On-time working days in a row",
  best: "Best streak",
  bestHint: "Longest run this month",
  badges: "Badges",
  noBadges: "No badges yet. The first one comes after five on-time " +
    "working days in a row.",
  badgeFirst: "First week on time",
  badgeFirstWhat: "Five on-time working days in a row.",
  badgeTen: "Ten in a row",
  badgeTenWhat: "Ten on-time working days in a row.",
  badgeTwenty: "Twenty in a row",
  badgeTwentyWhat: "Twenty on-time working days in a row.",
  badgeSteady: "Steady month",
  badgeSteadyWhat: "Every working day on time in a month with at least ten " +
    "working days.",
  place: "Your place on the team list",
  placeOf: "{rank} of {n}",
  notListed: "You are not on the team list today. A streak starts with " +
    "the next on-time working day.",
  why: "Why this figure",
  boardTitle: "Team leaderboard",
  boardLede: "Current on-time streaks. Only people with a streak of one " +
    "day or more are listed.",
  boardEmpty: "Nobody has a streak yet today. The list fills as on-time " +
    "working days come in.",
  boardOff: "The team leaderboard is off. HR or the General manager turns " +
    "it on in Setup.",
  streakDays: "{n} in a row",
  exScope: "Working days this month, up to today",
  exStreakTitle: "Current on-time streak",
  exStreakSummary: "On-time working days in a row, counted up to the " +
    "most recent working day this month.",
  exBestTitle: "Best on-time streak",
  exBestSummary: "The longest run of on-time working days this month.",
  exRankTitle: "Place on the team list",
  exRankSummary: "How many people on the list have a longer streak, " +
    "then you.",
  exSubject: "{name}",
  exWorking: "Working days counted",
  exBeforeMiss: "Working days up to the last day not on time",
  exCurrent: "Current on-time streak",
  exBest: "Longest run of on-time working days",
  exAhead: "People on the list with a longer streak",
  exYou: "You",
  exPlace: "Place on the team list",
  exRule: "A day on time keeps the streak. A day that was not on time, " +
    "or was absent, ends it. Days off, public holidays and days with no " +
    "record are skipped and do not end it.",
  exCitation: "Demo attendance rule set (fictional)",
  exNotComputed: "Days before this month are not counted.",
  exRankRule: "Only people with a current streak of one day or more are " +
    "on the list.",
};

declare module "../types" {
  interface EnCatalogParts { streaks: typeof streaks }
}
