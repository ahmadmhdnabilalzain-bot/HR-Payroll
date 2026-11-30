/**
 * CRM and sales (LEDGER 24dk, task 16): refusals. A refusal names a
 * rule and never carries an amount, a name or a number.
 */
export const CRM_ERROR_STATUS = {
  /** The module is not switched on for this company. */
  MODULE_OFF: 403,
  CRM_NO_SEAT: 403,
  CRM_READ_ONLY: 403,
  CRM_NOT_OWNER: 403,
  CRM_MANAGER_ONLY: 403,
  CRM_SIGN_OWN: 403,
  CRM_SIGN_ROLE: 403,
  CRM_NOT_FOUND: 404,
  CRM_LEAD_CLOSED: 409,
  CRM_OPP_CLOSED: 409,
  CRM_QUOTE_STATE: 409,
  CRM_STAGE_GATE: 422,
  CRM_STAGE_UNKNOWN: 422,
  CRM_LOST_REASON_REQUIRED: 422,
  CRM_UNKNOWN_CODE: 422,
  CRM_BAD_TEMPLATE: 422,
  CRM_QUOTE_NEEDS_FILES: 422,
  CRM_TOTAL_TOO_LARGE: 422,
} as const;
