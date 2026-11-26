/**
 * Plan 12 error codes with their statuses, spread into ERROR_STATUS.
 * Each task appends its own codes here.
 */
export const TAX_ERROR_STATUS = {
  TAX_PROFILE_VERSION_CONFLICT: 409,
  TAX_CATEGORY_CODE_TAKEN: 409,
  TAX_CATEGORY_NOT_FOUND: 404,
  TAX_PROFILE_INCOMPLETE: 422,
} as const;
