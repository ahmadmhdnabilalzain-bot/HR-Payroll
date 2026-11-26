import type { ExpiryState } from "@payroll/contract";
import { addMonthsClamped, daysBetween } from "@payroll/engine";

/**
 * Expiry from a company-entered validity, clamped to the month end
 * (convention, not law: 31 January plus one month is 28 or 29
 * February). Pure.
 */
export function deriveExpiry(issuedOn: string,
  validityMonths: number | null): string | null {
  return validityMonths === null ? null
    : addMonthsClamped(issuedOn, validityMonths);
}

/** `today` is the Dubai date; `alertDays` a company setting. */
export function expiryState(expiresOn: string | null, today: string,
  alertDays: number): ExpiryState {
  if (expiresOn === null) return "none";
  if (today > expiresOn) return "expired";
  return daysBetween(today, expiresOn) <= alertDays ? "due-soon" : "valid";
}
