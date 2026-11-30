/** Wording for vacancy codes. Seat figures are in hundredths. */
export const EN: Record<string, string> = {
  FTE_ABOVE_ZERO:
    "The FTE must be above 0 (50 for half time, 100 for full time).",
  FTE_AT_MOST_FULL: "The FTE is at most 100 (full time).",
  NO_VACANCY_RAISED:
    "The position \"{title}\" has {approved} approved seats, {filled} " +
    "filled and {committed} being recruited (in hundredths of a seat), so " +
    "{free} are free but {needed} are needed. A headcount change request " +
    "has been raised for HR to sign off. Submit again once it is booked.",
  NO_VACANCY_ASK_HR:
    "The position \"{title}\" has {approved} approved seats, {filled} " +
    "filled and {committed} being recruited (in hundredths of a seat), so " +
    "{free} are free but {needed} are needed. Ask HR to raise the " +
    "approved headcount first.",
};
