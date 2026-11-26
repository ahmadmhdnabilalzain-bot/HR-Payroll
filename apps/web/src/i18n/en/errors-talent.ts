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
};
