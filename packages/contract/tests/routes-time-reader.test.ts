import { describe, expect, it } from "vitest";
import {
  AttendanceRecord,
  buildOpenApi,
  DeviceRegistryInput,
  DeviceRegistryQuery,
  ReaderSyncLogQuery,
  ReaderSyncLogEntry,
  READER_PAGE_MAX,
  EXAMPLES,
  ERROR_STATUS,
  ReaderSyncRequest,
  ROUTES,
  SCHEMAS,
  TIME_READER_ROUTES,
} from "../src/index";

const IDS = ["listReaderDevices", "registerReaderDevice", "runReaderSync",
  "listReaderSyncRuns", "retryReaderSync", "getReaderHealth"];

describe("live reader sync routes", () => {
  it("are exactly these six, in order, for owner and HR", () => {
    expect(TIME_READER_ROUTES.map((r) => r.id)).toEqual(IDS);
    for (const r of TIME_READER_ROUTES) {
      expect(r.auth, r.id).toBe("tenant");
      const want = r.id === "getReaderHealth" ? ["owner", "hr", "it"]
        : ["owner", "hr"];
      expect([...r.roles], r.id).toEqual(want);
      expect(r.mfa, r.id).toBe(false);
      expect(ROUTES, r.id).toContain(r);
    }
  });
  it("are in the OpenAPI document with their schemas", () => {
    const doc = buildOpenApi();
    const reg = doc.paths["/v1/attendance/readers/devices"] as
      Record<string, { operationId: string }>;
    expect(reg.get?.operationId).toBe("listReaderDevices");
    expect(reg.post?.operationId).toBe("registerReaderDevice");
    const rp = "/v1/attendance/readers/sync-runs/{id}/retry";
    const retry = doc.paths[rp] as Record<string, { operationId: string }>;
    expect(retry.post?.operationId).toBe("retryReaderSync");
    for (const name of ["DeviceRegistryEntry", "DeviceRegistryList",
      "ReaderSyncRun", "ReaderSyncLog", "ReaderSyncLogEntry",
      "ReaderHealth"]) {
      expect(doc.components.schemas, name).toHaveProperty(name);
      expect(SCHEMAS[name]?.safeParse(EXAMPLES[name]).success, name)
        .toBe(true);
    }
  });
  it("a registry entry: code, site, kind, active", () => {
    const ok = { code: "DEMO-RD-01", site: "Head office", kind: "face" };
    expect(DeviceRegistryInput.parse(ok).active).toBe(true);
    for (const bad of [{ code: "demo rd" }, { site: "" },
      { kind: "iris" }, { active: "yes" }, { extra: 1 }]) {
      expect(DeviceRegistryInput.safeParse({ ...ok, ...bad }).success,
        JSON.stringify(bad)).toBe(false);
    }
    expect(ReaderSyncRequest.safeParse({ deviceCode: "DEMO-RD-01" })
      .success).toBe(true);
    expect(ReaderSyncRequest.safeParse({}).success).toBe(false);
  });
  it("attendance knows the device and reader sources", () => {
    const shape = AttendanceRecord.shape.source;
    expect(shape.options).toEqual(["self", "hr", "correction", "device",
      "reader"]);
  });
  it("error codes and their statuses", () => {
    expect(ERROR_STATUS.READER_DEVICE_EXISTS).toBe(409);
    expect(ERROR_STATUS.READER_DEVICE_INACTIVE).toBe(422);
    expect(ERROR_STATUS.READER_RUN_NOT_RETRYABLE).toBe(409);
  });
  it("lists take a limit (at most 200) and an after cursor", () => {
    expect(READER_PAGE_MAX).toBe(200);
    expect(ReaderSyncLogQuery.safeParse({ limit: "200" }).success).toBe(true);
    expect(ReaderSyncLogQuery.safeParse({ limit: "201" }).success).toBe(false);
    expect(ReaderSyncLogQuery.safeParse({ limit: "0" }).success).toBe(false);
    expect(ReaderSyncLogQuery.safeParse({ after: "nonsense" }).success)
      .toBe(false);
    expect(DeviceRegistryQuery.safeParse({ limit: 5, after: "DEMO-RD-01" })
      .success).toBe(true);
    expect(DeviceRegistryQuery.safeParse({ after: "bad code" }).success)
      .toBe(false);
  });
  it("an error row carries the line's place and problem, no raw line", () => {
    const e = { index: 3, problem: "person", raw: "DEMO-RD-01,,x,in" };
    const parsed = ReaderSyncLogEntry.shape.errors.element.parse(e);
    expect(Object.keys(parsed).sort()).toEqual(["index", "problem"]);
    expect(ReaderSyncLogEntry.shape.errors.element.shape).not.toHaveProperty(
      "raw");
  });
  it("the employment problems are error words too", () => {
    const ok = ReaderSyncLogEntry.shape.errors.element.safeParse({
      index: 0, problem: "after-last-working-date" });
    expect(ok.success).toBe(true);
  });
});
