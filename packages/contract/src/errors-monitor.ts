/**
 * Error monitoring codes (24al, 24cy), merged into ERROR_STATUS.
 * MONITOR_REPORT_HAS_DATA: a field of an error report still carries a
 * value scrubbing would remove (an email, a phone, an Emirates ID, an
 * IBAN, a name, an amount, an address with ids); the report is refused
 * and nothing is stored. MONITOR_RULES_INVALID: an alert rule set the
 * evaluator cannot use (duplicate ids, a blank name).
 * MONITOR_RULES_CHANGED: the rule set moved on since it was read.
 */
export const MONITOR_ERROR_STATUS = {
  MONITOR_REPORT_HAS_DATA: 422,
  MONITOR_RULES_INVALID: 422,
  MONITOR_RULES_CHANGED: 409,
} as const;
