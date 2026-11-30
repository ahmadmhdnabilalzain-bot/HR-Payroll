/**
 * The helpdesk's clock. The service level maths counts whole minutes
 * on the Dubai calendar (UTC+4, no daylight saving), so working hours
 * mean the hours a desk in Dubai keeps.
 */
const OFFSET = 240;

/** Whole Dubai minutes since 1970-01-01 of an ISO instant. */
export const minuteOf = (iso: string): number =>
  Math.floor(Date.parse(iso) / 60_000) + OFFSET;

/** The ISO instant of a Dubai minute. */
export const isoOfMinute = (m: number): string =>
  new Date((m - OFFSET) * 60_000).toISOString();
