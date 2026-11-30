/**
 * Wording for the codes the generic punch-push adapter returns. The
 * logic never builds English; callers look a code up here.
 */
export const EN: Record<string, string> = {
  NEEDS_CODE_AND_TIME: "A line needs an employee code and a time " +
    "separated by a tab.",
  BAD_CODE: "The code is not a device user code.",
  BAD_TIME: "\"{time}\" is not a date and time.",
  TIME_BEFORE_MIN_YEAR: "The time is before {year}; the device clock " +
    "is probably not set.",
  TIME_IN_FUTURE: "The time is in the future; check the device clock " +
    "and offset.",
};
