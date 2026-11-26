/** Messages for Plan 10's error codes (performance, learning, talent). */
export const talentErrors = {
  SETTINGS_VERSION_CONFLICT: "Someone else changed these settings. " +
    "Reload them and try again.",
  SKILL_NAME_TAKEN: "A skill with this name already exists.",
  SKILL_RETIRED: "This skill is retired. Choose another skill.",
  SKILL_SCALE_NOT_SET: "Choose a skill rating scale in the talent " +
    "settings first.",
  RATING_NOT_IN_SCALE: "Choose a value from the rating scale.",
  CANDIDATE_INVALID: "Each candidate must be an active employee, listed " +
    "once, and not the current holder.",
  PERIOD_MISMATCH: "A key result must have the same period as its " +
    "objective.",
  GOAL_OWNER_MISMATCH: "The goal must belong to the KPI's owner.",
  READING_IN_FUTURE: "A reading cannot be dated in the future.",
  KPI_NO_PROGRESS: "This KPI has no progress yet, so no goal check-in " +
    "can be made.",
  KPI_CLOSED: "This KPI is closed. Reopen it to add readings.",
  OWNER_REQUIRED: "Choose the employee who owns this item.",
  PARENT_INVALID: "The parent objective must exist and share the same " +
    "period.",
  CYCLE_NOT_DRAFT: "This cycle has been opened and can no longer be " +
    "edited.",
  CYCLE_NOT_OPEN: "This cycle is not open for reviews.",
  NO_PARTICIPANTS: "No active employee matches this cycle's " +
    "participants.",
  REVIEW_KIND_DISABLED: "This kind of review is turned off for this " +
    "cycle.",
  REVIEW_SUBMITTED: "This review was already submitted and cannot be " +
    "changed.",
  REVIEW_INCOMPLETE: "Answer every rating question before you submit.",
  ANSWER_INVALID: "An answer does not match the cycle's questions.",
  PEER_INVALID: "Peers must be active colleagues with a login, not the " +
    "person reviewed or their manager.",
  PEER_COUNT: "Too many peers for this cycle.",
  PEER_ALREADY_SUBMITTED: "This peer has already submitted a review and " +
    "cannot be removed.",
  SCALE_RETIRED: "The rating scale is retired. Choose an active scale.",
  CYCLE_NOT_CALIBRATING: "This cycle is not in calibration.",
  FINAL_RATINGS_MISSING: "Set a final rating for every person before " +
    "closing the cycle.",
  BONUS_PLAN_INVALID: "The bonus plan must list every rating of the " +
    "cycle's scale exactly once.",
  BONUS_PLAN_LOCKED: "Proposals were already made from this plan, so it " +
    "can no longer change.",
  BONUS_PLAN_MISSING: "Set the bonus plan for this cycle first.",
  CYCLE_NOT_CLOSED: "Close the appraisal cycle first.",
  PROPOSAL_NOT_PROPOSED: "This proposal was already decided.",
  PROPOSAL_NOT_APPROVED: "Only an approved proposal can be marked as " +
    "included.",
  BONUS_RUN_MISMATCH: "The pay run is for a different month than the " +
    "bonus.",
  BONUS_NOT_IN_RUN: "The pay run has no matching bonus line for this " +
    "person. Add the one-off to the run first.",
  COURSE_RETIRED: "This course is retired. Choose an active course.",
  ASSIGNMENT_TRANSITION: "This training cannot move to that status from " +
    "where it is now.",
  COMPLETION_IN_FUTURE: "The completion date cannot be in the future.",
  KUDOS_SELF: "You cannot send kudos to yourself.",
  KUDOS_RECIPIENT_INVALID: "Kudos can go only to current colleagues.",
  KUDOS_VALUE_UNKNOWN: "Choose one of your company's values.",
  SURVEY_NOT_DRAFT: "This survey has been opened and can no longer be " +
    "edited.",
  SURVEY_NOT_OPEN: "This survey is not open for answers.",
  SURVEY_NOT_CLOSED: "Results appear only after the survey closes.",
  ALREADY_RESPONDED: "You have already answered this survey.",
  SURVEY_EMPTY_AUDIENCE: "No current colleague with a login is in this " +
    "survey's audience.",
};
