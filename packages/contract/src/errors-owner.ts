/**
 * Plan 11 error codes with their HTTP status (merged into
 * ERROR_STATUS). Plan 3's RUN_NOT_DRAFT and RUN_NOT_APPROVED and Plan
 * 9's RANGE_TOO_LONG and CORRECTION_NOT_PENDING are reused, not
 * redefined.
 */
export const OWNER_ERROR_STATUS = {
  FINDING_NOT_FOUND: 404,
  GATE_NOT_CLEAR: 409,
  FINDING_NOT_ACKNOWLEDGEABLE: 422,
  RUN_VOID: 409,
  REPLAY_CHANGE_INVALID: 422,
  EMPLOYEE_NOT_IN_RUN: 422,
} as const;
