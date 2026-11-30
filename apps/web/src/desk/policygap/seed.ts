/**
 * The written policy lines this page compares, as the company's own
 * policy library words them (the unit test checks each phrase is still
 * in the library). They are settings of the company, not a rule of law:
 * the page shows them as "set by your company". FICTIONAL sample data.
 */
export const PROBATION_CAP_MONTHS = 6;
export const SICK_PROOF_WORKING_DAYS = 3;
export const LEAVE_AHEAD_DAYS = 7;
export const LEAVE_AHEAD_OVER_DAYS = 3;

/** The phrase in the policy library each number is read from. */
export const POLICY_PHRASES: readonly (readonly [string, string])[] = [
  ["probation", "never longer than six months"],
  ["leave", "Within three working days"],
  ["leave", "Ask at least one week ahead for more than three days"],
  ["notice", "The notice period is written in your contract"],
];

/**
 * Sample detail: the demo's leave requests keep no asked-on date, so
 * these dates (request id to the day it was asked) are made up for the
 * demo and said so on the page. A real company reads its own dates.
 */
export const SAMPLE_ASKED: Readonly<Record<string, string>> = {
  "lr-003": "2026-04-01", "lr-004": "2026-10-22", "lr-005": "2026-10-26",
  "lr-103": "2025-08-01", "lr-110": "2025-09-01", "lr-124": "2025-09-25",
};
