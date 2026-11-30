import type { GeoPoint } from "@payroll/contract";
import {
  impossibleTravel, phoneParams,
} from "@payroll/engine/phoneclock";
import type { Reading } from "./geofence";

/**
 * Optional extra checks on a phone clock-in, beside the geofence in
 * geofence.ts. Policy "off" (the default) applies nothing, so today's
 * behaviour is unchanged. Policy "record" only reports an exception
 * for the caller to store: like the geofence it never refuses a
 * punch. It takes the previous punch from the caller and keeps no
 * coordinate itself.
 */
export type PhoneCheckPolicy = "off" | "record";

export const DEFAULT_PHONE_CHECK_POLICY: PhoneCheckPolicy = "off";

export type PhoneCheckException = "weak-fix" | "impossible-travel" | null;

export interface PreviousPunch { point: GeoPoint; atMs: number }

export interface PhoneCheckResult {
  applied: boolean;
  exception: PhoneCheckException;
}

const toPoint = (p: GeoPoint) => ({ latitude: p.lat, longitude: p.lng });

export function phoneChecks(policy: PhoneCheckPolicy, onDate: string,
  reading: Reading | null, previous: PreviousPunch | null,
  nowMs: number): PhoneCheckResult {
  if (policy === "off" || reading === null) {
    return { applied: false, exception: null };
  }
  const p = phoneParams(onDate);
  if (reading.accuracyM > p.maxAccuracyMeters) {
    return { applied: true, exception: "weak-fix" };
  }
  if (previous !== null && impossibleTravel(
    { point: toPoint(previous.point), atMs: previous.atMs },
    { point: toPoint(reading), atMs: nowMs }, p)) {
    return { applied: true, exception: "impossible-travel" };
  }
  return { applied: true, exception: null };
}
