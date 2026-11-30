import { describe, expect, it } from "vitest";
import {
  describeSchedule, isDue, jobParams, latestDailySlot, nextDue,
  retryDelayMinutes, type Schedule,
} from "../src/joblease";

const P = jobParams("2026-11-30");
const at = (s: string) => Date.parse(s);
const iso = (ms: number) => new Date(ms).toISOString();
const daily: Schedule = { kind: "daily", hour: 6, minute: 30 };
// 06:30 at +04:00 is 02:30 UTC.

describe("latest daily slot", () => {
  it("is today's slot once it has passed", () => {
    expect(iso(latestDailySlot(P, 6, 30, at("2026-11-30T05:00:00Z"))))
      .toBe("2026-11-30T02:30:00.000Z");
  });
  it("is yesterday's slot before it", () => {
    expect(iso(latestDailySlot(P, 6, 30, at("2026-11-30T01:00:00Z"))))
      .toBe("2026-11-29T02:30:00.000Z");
  });
});

describe("retry delay", () => {
  it("starts at 30 minutes and doubles up to 4 hours", () => {
    const d = [1, 2, 3, 4, 5, 9].map((n) => retryDelayMinutes(P, n, 60));
    expect(d).toEqual([30, 60, 120, 240, 240, 240]);
  });
  it("uses a shorter own interval", () => {
    expect(retryDelayMinutes(P, 1, 10)).toBe(10);
  });
});

describe("next due", () => {
  it("is now for an interval job that never ran", () => {
    const now = at("2026-11-30T10:00:00Z");
    expect(nextDue(P, { kind: "every", minutes: 10 }, null, now)).toEqual(now);
  });
  it("starts a never-run daily job within the grace window", () => {
    const now = at("2026-11-30T03:30:00Z");
    expect(iso(nextDue(P, daily, null, now)))
      .toBe("2026-11-30T02:30:00.000Z");
  });
  it("waits for the next slot when the grace window has passed", () => {
    const now = at("2026-11-30T08:00:00Z");
    expect(iso(nextDue(P, daily, null, now)))
      .toBe("2026-12-01T02:30:00.000Z");
  });
  it("adds the interval to the last start", () => {
    const last = { startedAtMs: at("2026-11-30T10:00:00Z"),
      status: "SUCCEEDED" as const };
    expect(iso(nextDue(P, { kind: "every", minutes: 15 }, last,
      at("2026-11-30T10:05:00Z"))))
      .toBe("2026-11-30T10:15:00.000Z");
  });
  it("retries a failed run after the back-off", () => {
    const last = { startedAtMs: at("2026-11-30T10:00:00Z"),
      status: "FAILED" as const, consecutiveFailures: 2 };
    expect(iso(nextDue(P, { kind: "every", minutes: 120 }, last,
      at("2026-11-30T10:05:00Z"))))
      .toBe("2026-11-30T11:00:00.000Z");
  });
  it("runs a daily job again at the next slot after it ran", () => {
    const last = { startedAtMs: at("2026-11-30T02:31:00Z"),
      status: "SUCCEEDED" as const };
    expect(iso(nextDue(P, daily, last, at("2026-11-30T09:00:00Z"))))
      .toBe("2026-12-01T02:30:00.000Z");
  });
});

describe("is due", () => {
  it("is never due while running", () => {
    const last = { startedAtMs: at("2026-11-30T00:00:00Z"),
      status: "RUNNING" as const };
    expect(isDue(P, { kind: "every", minutes: 1 }, last,
      at("2026-11-30T09:00:00Z"))).toBe(false);
  });
  it("is due when the next moment has passed", () => {
    const last = { startedAtMs: at("2026-11-30T08:00:00Z"),
      status: "SUCCEEDED" as const };
    expect(isDue(P, { kind: "every", minutes: 30 }, last,
      at("2026-11-30T08:31:00Z"))).toBe(true);
  });
});

describe("describe schedule", () => {
  it("returns codes with params, not wording", () => {
    expect(describeSchedule(daily)).toEqual(
      { code: "SCHEDULE_DAILY", params: { time: "06:30" } });
    expect(describeSchedule({ kind: "every", minutes: 60 }).code)
      .toBe("SCHEDULE_HOURLY");
    expect(describeSchedule({ kind: "every", minutes: 180 }).params)
      .toEqual({ hours: "3" });
    expect(describeSchedule({ kind: "every", minutes: 10 }).code)
      .toBe("SCHEDULE_MINUTES");
  });
});
