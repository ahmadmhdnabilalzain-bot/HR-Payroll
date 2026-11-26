/**
 * Plan 10 audit keys: ids, counts, flags and closed words only. Never
 * a rating, answer, comment, reason, message, KPI value, skill level,
 * readiness, amount or survey answer (see talent/audit.ts). Shared
 * keys (`changed`, `count`, `status`, `kind`) are the earlier plans'.
 */
type Check = (v: unknown) => boolean;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const uuid: Check = (v) => typeof v === "string" && UUID_RE.test(v);
const oneOf = (values: readonly string[]): Check => (v) =>
  typeof v === "string" && values.includes(v);
const listOf = (c: Check): Check => (v) => Array.isArray(v) &&
  v.length <= 20 && v.every(c);

export const TALENT_AUDIT_CHECKS: Record<string, Check> = {
  skillId: uuid,
  // Which level fields an employee skill write set (names, no values).
  fields: listOf(oneOf(["self", "confirmed", "note"])),
  // The reading's date (not its value) and whether a goal was checked in.
  asOf: (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v),
  goalCheckIn: (v) => typeof v === "boolean",
  participantCount: (v) => Number.isSafeInteger(v),
  copied: (v) => Number.isSafeInteger(v),
  // Bonus generation counts (`payRunId` is Plan 6's key).
  created: (v) => Number.isSafeInteger(v),
  existing: (v) => Number.isSafeInteger(v),
  skipped: (v) => Number.isSafeInteger(v),
  courseId: uuid,
  // Kudos: how many recipients and whether a company value was tagged.
  recipientCount: (v) => Number.isSafeInteger(v),
  withValue: (v) => typeof v === "boolean",
  // Surveys: counts only (no response is ever audited).
  invitedCount: (v) => Number.isSafeInteger(v),
  responseCount: (v) => Number.isSafeInteger(v),
};
