import { IdParams } from "./primitives";
import { IT, PAYROLL, ten, type RouteDef } from "./route-def";
import {
  DeviceRegistryEntry,
  DeviceRegistryInput,
  DeviceRegistryList,
  DeviceRegistryQuery,
  ReaderHealth,
  ReaderSyncLog,
  ReaderSyncLogQuery,
  ReaderSyncRequest,
  ReaderSyncRun,
} from "./time-reader";

const P = "/v1/attendance/readers";
const one = { params: IdParams };

/**
 * Live reader sync: the reader registry, one sync run, the sync log
 * and a retry of a failed run. Owner and HR only; the health figures
 * are also open to the IT seat (they carry no person and no pay).
 */
export const TIME_READER_ROUTES: readonly RouteDef[] = [
  ten(PAYROLL, { id: "listReaderDevices", method: "GET",
    path: `${P}/devices`, query: DeviceRegistryQuery,
    response: DeviceRegistryList }),
  ten(PAYROLL, { id: "registerReaderDevice", method: "POST",
    path: `${P}/devices`, body: DeviceRegistryInput,
    response: DeviceRegistryEntry, status: 201 }),
  ten(PAYROLL, { id: "runReaderSync", method: "POST", path: `${P}/sync`,
    body: ReaderSyncRequest, response: ReaderSyncRun, status: 201 }),
  ten(PAYROLL, { id: "listReaderSyncRuns", method: "GET",
    path: `${P}/sync-runs`, query: ReaderSyncLogQuery,
    response: ReaderSyncLog }),
  ten(PAYROLL, { id: "retryReaderSync", method: "POST",
    path: `${P}/sync-runs/{id}/retry`, ...one, response: ReaderSyncRun,
    status: 201 }),
  ten([...PAYROLL, ...IT], { id: "getReaderHealth", method: "GET",
    path: `${P}/health`, response: ReaderHealth }),
];
