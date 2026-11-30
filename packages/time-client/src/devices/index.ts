/**
 * Attendance devices (biometric and card readers): one adapter
 * interface, three fictional reader families and a Standard CSV, the
 * line parser with line-level errors, duplicate detection, the badge
 * matcher and the deterministic Demo device. Pure: no clock, network
 * or storage; the app passes the date in.
 */
export * from "./types";
export * from "./adapters";
export * from "./parse";
export * from "./match";
export * from "./demo";
export { badgeKey } from "./fields";

/** Gulf Standard Time, minutes ahead of UTC (no daylight saving). */
export const DUBAI_OFFSET_MINUTES = 240;

/** A device's local `YYYY-MM-DDTHH:MM:SS` as a UTC timestamp (Z). */
export function localToUtc(at: string,
  offsetMinutes = DUBAI_OFFSET_MINUTES): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})$/.exec(at);
  if (m === null) throw new Error(`localToUtc: bad time ${at}`);
  const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]),
    Number(m[4]), Number(m[5]), Number(m[6])) - offsetMinutes * 60_000;
  return new Date(ms).toISOString();
}
