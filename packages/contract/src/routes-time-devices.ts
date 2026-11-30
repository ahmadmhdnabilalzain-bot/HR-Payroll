import { IdParams } from "./primitives";
import { PAYROLL, ten, type RouteDef } from "./route-def";
import {
  DevicePunch,
  DevicePunchDecline,
  DevicePunchImport,
  DevicePunchImportResult,
  DevicePunchList,
  DevicePunchMatch,
  DevicePunchQuery,
} from "./time-devices";

const P = "/v1/attendance/device-punches";
const one = { params: IdParams };

/**
 * Attendance device punches: a reader's gateway posts normalised
 * punches (each waits as `awaiting-match`), HR lists them, matches one
 * to a person or declines it. Owner and HR only.
 */
export const TIME_DEVICE_ROUTES: readonly RouteDef[] = [
  ten(PAYROLL, { id: "importDevicePunches", method: "POST", path: P,
    body: DevicePunchImport, response: DevicePunchImportResult,
    status: 201 }),
  ten(PAYROLL, { id: "listDevicePunches", method: "GET", path: P,
    query: DevicePunchQuery, response: DevicePunchList }),
  ten(PAYROLL, { id: "matchDevicePunch", method: "POST",
    path: `${P}/{id}/match`, ...one, body: DevicePunchMatch,
    response: DevicePunch }),
  ten(PAYROLL, { id: "declineDevicePunch", method: "POST",
    path: `${P}/{id}/decline`, ...one, body: DevicePunchDecline,
    response: DevicePunch }),
];
