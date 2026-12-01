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

export { DUBAI_OFFSET_MINUTES, localToUtc } from "./time";

// Reader sync (pure): the Demo reader, the sync run and retry.
export * from "../reader";
