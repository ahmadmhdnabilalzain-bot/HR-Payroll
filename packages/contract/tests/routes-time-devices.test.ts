import { describe, expect, it } from "vitest";
import {
  buildOpenApi,
  DevicePunchImport,
  DevicePunchInput,
  EXAMPLES,
  ERROR_STATUS,
  ROUTES,
  SCHEMAS,
  TIME_DEVICE_ROUTES,
} from "../src/index";

const IDS = ["importDevicePunches", "listDevicePunches", "matchDevicePunch",
  "declineDevicePunch"];

describe("attendance device punch routes", () => {
  it("are exactly these four, in order, for owner and HR", () => {
    expect(TIME_DEVICE_ROUTES.map((r) => r.id)).toEqual(IDS);
    for (const r of TIME_DEVICE_ROUTES) {
      expect(r.auth, r.id).toBe("tenant");
      expect([...r.roles], r.id).toEqual(["owner", "hr"]);
      expect(r.mfa, r.id).toBe(false);
      expect(ROUTES, r.id).toContain(r);
    }
  });
  it("are in the OpenAPI document with their schemas", () => {
    const doc = buildOpenApi();
    const item = doc.paths["/v1/attendance/device-punches"] as
      Record<string, { operationId: string }>;
    expect(item.post?.operationId).toBe("importDevicePunches");
    expect(item.get?.operationId).toBe("listDevicePunches");
    expect(doc.components.schemas).toHaveProperty("DevicePunch");
    expect(doc.components.schemas).toHaveProperty("DevicePunchImport");
    for (const name of ["DevicePunch", "DevicePunchImportResult",
      "DevicePunchList"]) {
      expect(SCHEMAS[name]?.safeParse(EXAMPLES[name]).success, name)
        .toBe(true);
    }
  });
  it("a punch must be normalised: code, badge, UTC time", () => {
    const ok = { deviceCode: "NG-HQ-01", badge: "0017",
      at: "2026-10-27T03:45:12Z", direction: "in" };
    expect(DevicePunchInput.safeParse(ok).success).toBe(true);
    for (const bad of [{ deviceCode: "ng hq" }, { badge: "" },
      { at: "2026-10-27T07:45:12+04:00" }, { direction: "both" },
      { extra: 1 }]) {
      expect(DevicePunchInput.safeParse({ ...ok, ...bad }).success,
        JSON.stringify(bad)).toBe(false);
    }
    expect(DevicePunchImport.safeParse({ punches: [] }).success)
      .toBe(false);
  });
  it("a decided punch answers 409", () => {
    expect(ERROR_STATUS.DEVICE_PUNCH_NOT_AWAITING).toBe(409);
  });
});
