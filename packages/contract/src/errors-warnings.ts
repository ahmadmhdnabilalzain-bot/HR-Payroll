/**
 * Warning case codes (24ce), merged into ERROR_STATUS.
 * WARNING_NOT_BOOKED: the case is no longer waiting (signed off,
 * declined or taken back). WARNING_STATEMENT_REQUIRED: sign off needs
 * the person's statement first. WARNING_EVIDENCE_USED: a date is
 * already part of an earlier case for this person and rule.
 * WARNING_NO_SUGGESTION: the rule does not suggest a letter now.
 * WARNING_SANCTION_OVER_LIMIT: the days are over the number the
 * sanction was checked against. WARNING_SETTINGS_CHANGED: the settings
 * moved on since they were read. WARNING_NOT_ISSUED: the step needs a
 * signed-off letter. WARNING_GRIEVANCE_EXISTS / _NOT_OPEN: one
 * grievance per letter, answered once. JUSTIFICATION_EXISTS: the day
 * already has a live record. JUSTIFICATION_DECIDED: decided already.
 */
export const WARNING_ERROR_STATUS = {
  WARNING_NOT_BOOKED: 409,
  WARNING_NOT_ISSUED: 409,
  WARNING_STATEMENT_REQUIRED: 409,
  WARNING_EVIDENCE_USED: 409,
  WARNING_GRIEVANCE_EXISTS: 409,
  WARNING_GRIEVANCE_NOT_OPEN: 409,
  WARNING_SETTINGS_CHANGED: 409,
  JUSTIFICATION_EXISTS: 409,
  JUSTIFICATION_DECIDED: 409,
  WARNING_NO_SUGGESTION: 422,
  WARNING_SANCTION_OVER_LIMIT: 422,
  WARNING_SETTINGS_INVALID: 422,
} as const;
