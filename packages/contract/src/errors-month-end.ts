/**
 * Finance slice E: month-end refusals. A refusal names a rule and
 * never carries an amount, a number or a name.
 */
export const MONTH_END_ERROR_STATUS = {
  MONTH_END_NOT_FOUND: 404,
  SCHEDULE_NOT_FOUND: 404,
  MONTH_END_EXISTS: 409,
  MONTH_END_NOT_WAITING: 409,
  SCHEDULE_NOT_WAITING: 409,
  DRY_RUN_STALE: 409,
  MONTH_END_POSTING_FAILED: 409,
  MONTH_END_BLOCKED: 422,
  MONTH_END_ENTITY_SCOPE: 422,
  MONTH_END_LEAVE_TYPE: 422,
  PROVISION_NEGATIVE: 422,
  SCHEDULE_SHAPE: 422,
} as const;

/**
 * Why a month end cannot go on, as stable codes (never prose). The
 * dry run lists them in `blocked` with the item they belong to and a
 * detail (an event, an account code or an engine code, never an amount
 * or a name). The words for each live in the web catalogue, English and
 * Arabic, under `BLOCKED_<code>`.
 */
export const BLOCKED_REASON_CODES = [
  "MONTH_END_OUT_OF_ORDER",
  "ACCRUAL_METHOD_NOT_SET",
  "ACTUARIAL_FIGURE_MISSING",
  "NO_RULE",
  "RULE_REFUSED",
  "ACCOUNT_NOT_OPEN",
  "PERIOD_CLOSED",
  "PERIOD_SOFT_CLOSED",
  "NO_OPEN_PERIOD",
  "POSTING_REFUSED",
] as const;
export type BlockedReasonCode = (typeof BLOCKED_REASON_CODES)[number];
