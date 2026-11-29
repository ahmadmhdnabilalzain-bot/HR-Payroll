import { createHash } from "node:crypto";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  isEnabled,
  readMonitorConfig,
  SERVER_ENV,
  WEB_ENV,
} from "../src/config";
import { routePattern } from "../src/route";
import { sha256Hex } from "../src/sha256";

describe("sha256Hex", () => {
  it("matches node:crypto on fixed and random input", () => {
    for (const s of ["", "abc", "a".repeat(55), "a".repeat(56),
      "a".repeat(64), "درهم"]) {
      expect(sha256Hex(s)).toBe(createHash("sha256").update(s).digest("hex"));
    }
    fc.assert(fc.property(fc.string({ maxLength: 300 }), (s) =>
      sha256Hex(s) === createHash("sha256").update(s).digest("hex")),
    { numRuns: 200 });
  });
});

describe("routePattern", () => {
  it("turns ids and slugs into :id and cuts query and fragment", () => {
    expect(routePattern("/v1/employees/9f8e7d6c-1234?x=AED5000#top", true))
      .toBe("/v1/employees/:id");
    expect(routePattern("https://a.example/people/ahmed-khan/pay"))
      .toBe("/people/:id/pay");
    expect(routePattern("/v1/pay-runs/:id/sif", true))
      .toBe("/v1/pay-runs/:id/sif");
  });
  it("a non-path is unknown", () => {
    expect(routePattern("AED 5000")).toBe("unknown");
    expect(routePattern(undefined)).toBe("unknown");
  });
});

describe("readMonitorConfig", () => {
  it("is off with no DSN, and with a malformed one", () => {
    expect(isEnabled(readMonitorConfig({}))).toBe(false);
    expect(isEnabled(readMonitorConfig({ MONITOR_DSN: "not a url" })))
      .toBe(false);
    expect(isEnabled(readMonitorConfig({ MONITOR_DSN: "javascript:1" })))
      .toBe(false);
  });
  it("defaults: errors 1, tracing 0, and reads both prefixes", () => {
    const dsn = "https://key@glitch.example/1";
    const s = readMonitorConfig({ MONITOR_DSN: dsn, MONITOR_TENANT: "acme",
      MONITOR_RELEASE: "abc1234" }, SERVER_ENV);
    expect(s).toMatchObject({ dsn, tenant: "acme", release: "abc1234",
      errorSampleRate: 1, tracesSampleRate: 0, environment: "production" });
    const w = readMonitorConfig({ VITE_MONITOR_DSN: dsn,
      VITE_MONITOR_TRACES_SAMPLE_RATE: "0.25" }, WEB_ENV);
    expect(w.tracesSampleRate).toBe(0.25);
  });
  it("a bad rate or label falls back", () => {
    const c = readMonitorConfig({ MONITOR_DSN: "https://k@h.example/1",
      MONITOR_ERROR_SAMPLE_RATE: "7", MONITOR_TENANT: "a b; AED 5" });
    expect(c.errorSampleRate).toBe(1);
    expect(c.tenant).toBe("unset");
  });
});
