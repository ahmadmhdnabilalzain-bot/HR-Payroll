/**
 * Reader sync examples. Fixture codes only ("DEMO-RD-01" is the Demo
 * reader's code; the Demo reader is fictional); arbitrary times.
 */
const id = (n: number) =>
  `00000000-0000-4000-8000-e${String(n).padStart(11, "0")}`;

const input = { code: "DEMO-RD-01", site: "Head office", kind: "face",
  active: true };
const entry = { id: id(1), ...input, connector: "demo-reader",
  connectorName: "Demo reader", cursor: "2026-10-27T04:30:00.000Z",
  lastSyncAt: "2026-10-27T04:30:00.000Z",
  createdAt: "2026-10-26T06:00:00.000Z" };
const log = { id: id(2), deviceCode: "DEMO-RD-01",
  connector: "demo-reader", status: "ok", failure: null, attempt: 1,
  retryOf: null, retried: false, cursorBefore: null,
  cursorAfter: "2026-10-27T04:30:00.000Z", pulled: 4, matched: 2,
  unmatched: 1, duplicates: 0,
  errors: [{ index: 3, problem: "person" }],
  startedAt: "2026-10-27T04:30:00.000Z" };

export const READER_EXAMPLES: Readonly<Record<string, unknown>> = {
  DeviceRegistryInput: input,
  DeviceRegistryEntry: entry,
  DeviceRegistryList: { items: [entry], truncated: false, next: null },
  ReaderSyncRequest: { deviceCode: "DEMO-RD-01" },
  ReaderSyncLogEntry: log,
  ReaderSyncLog: { items: [log], truncated: false, next: null },
  ReaderSyncRun: { ...log, attendanceIds: [id(3), id(4)],
    unmatchedPunchIds: [id(5)] },
  ReaderHealth: { devices: 1, activeDevices: 1,
    lastSyncAt: "2026-10-27T04:30:00.000Z", lastStatus: "ok",
    failedRuns: 0, errorCount: 1, awaitingMatch: 1 },
};
