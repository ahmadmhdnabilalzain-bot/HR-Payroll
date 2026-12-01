/** Messages for Plan 9's error codes (time, leave policy, WFH). */
export const timeErrors = {
  RANGE_TOO_LONG: "The date range is too long. Choose a shorter one.",
  HOLIDAY_EXISTS: "There is already a holiday on that date.",
  PERIOD_OVERLAP: "This period overlaps another one.",
  WORK_SITE_REQUIRED: "Choose at least one active work site.",
  OUTSIDE_SITE_REFUSED: "Clock-in is refused outside the work site. " +
    "Ask HR for a correction.",
  SHIFT_RETIRED: "That shift is retired. Choose another shift.",
  SWAP_SELF: "You cannot swap a shift with yourself.",
  SWAP_IN_PAST: "Shifts in the past cannot be swapped.",
  SWAP_ON_LEAVE: "One of the two people is on leave that day.",
  SWAP_NO_PUBLISHED_ENTRY: "Both days need a published shift or rest " +
    "day.",
  SWAP_NOT_PENDING: "This swap request is no longer waiting.",
  SWAP_ENTRY_CHANGED: "The roster changed since the request. Ask again.",
  NOT_SWAP_PARTY: "Only the colleague asked can answer this request.",
  REMOTE_NOT_ALLOWED: "Your profile does not allow remote work.",
  CORRECTION_NOT_PENDING: "This correction is no longer waiting.",
  CORRECTION_TIMES_INVALID: "Check the times: same day, not in the " +
    "future, at most 24 hours.",
  ATTENDANCE_OVERLAP: "These times overlap another record that day.",
  TIMESHEET_LOCKED: "That day's timesheet is submitted or signed off.",
  CLOCK_OUT_TOO_LATE: "It is more than 24 hours since you logged arrival. " +
    "Ask for a correction instead.",
  TIMESHEET_TRANSITION: "The timesheet cannot move to that state now.",
  PERIOD_NOT_ENDED: "The month has not ended yet.",
  OVERTIME_UNDECIDED: "Decide the overtime on every marked day first.",
  OVERTIME_DECISION_INVALID: "A decision is larger than the day allows.",
  LEAVE_BLACKOUT: "These dates are in a blackout period.",
  HALF_DAY_NOT_ALLOWED: "This leave type does not allow half days.",
  INVALID_DAY_PART: "Check the morning or afternoon choice.",
  LEAVE_ZERO_DAYS: "These dates count as no leave days.",
  REST_DAYS_NOT_SET: "Set the company rest days first.",
  LEAVE_POLICY_INVALID: "The leave policy is not valid.",
  RETENTION_REQUIRED: "Set how long tracking data is kept first.",
  IMPACT_ASSESSMENT_REQUIRED: "Confirm the impact assessment first.",
  NOTICE_REQUIRED: "Publish a tracking notice first.",
  NOTICE_VERSION_STALE: "The notice changed. Read the new one first.",
  TRACKING_DISABLED: "Work-from-home tracking is off.",
  NOT_TRACKED: "Tracking does not apply to you.",
  CONSENT_REQUIRED: "Tracking needs your consent to the current notice.",
  NOT_REMOTE_RECORD: "You have not logged attendance for remote work.",
  TRACKING_LIMIT_REACHED: "Tracking stopped: the departure log is missing.",
  ALREADY_PAUSED: "Tracking is already paused.",
  NOT_PAUSED: "Tracking is not paused.",
  SAMPLE_OUTSIDE_CLOCKED_TIME: "Some times are outside your clocked " +
    "time.",
  TRACKING_PAUSED: "Some times fall inside a pause.",
  LOCATION_TOO_FREQUENT: "Location is recorded once an hour only.",
  CATEGORY_NOT_COLLECTED: "The company does not collect categories.",
  LOCATION_NOT_COLLECTED: "The company does not collect location.",
  DEVICE_PUNCH_NOT_AWAITING: "This punch is already matched or " +
    "declined.",
  PUNCH_OUTSIDE_EMPLOYMENT: "This punch falls outside the " +
    "person's employment dates.",
  READER_DEVICE_EXISTS: "A reader with this code is already registered.",
  READER_DEVICE_INACTIVE: "This reader is not active. Make it active " +
    "before a sync.",
  READER_RUN_NOT_RETRYABLE: "Only a failed run that no one has tried " +
    "again can be retried.",
};
