import { describe, expect, it } from "vitest";
import { describeSchedule, isDue, latestDailySlot, nextDue, retryDelayMinutes } from "./schedule";

const at = (iso: string) => new Date(iso);

describe("latestDailySlot", () => {
  it("returns today's slot once the UAE time has passed", () => {
    // 06:00 UAE is 02:00 UTC.
    expect(latestDailySlot(6, 0, at("2026-11-16T03:00:00Z")).toISOString()).toBe("2026-11-16T02:00:00.000Z");
  });
  it("returns yesterday's slot before today's UAE time", () => {
    expect(latestDailySlot(6, 0, at("2026-11-16T01:00:00Z")).toISOString()).toBe("2026-11-15T02:00:00.000Z");
  });
  it("handles a UAE day that is ahead of the UTC day", () => {
    // 22:00 UTC on the 15th is 02:00 UAE on the 16th; the 01:00 UAE slot of the 16th has passed.
    expect(latestDailySlot(1, 0, at("2026-11-15T22:00:00Z")).toISOString()).toBe("2026-11-15T21:00:00.000Z");
  });
});

describe("nextDue and isDue", () => {
  const every10 = { kind: "every", minutes: 10 } as const;
  const daily6 = { kind: "daily", hourUae: 6, minute: 0 } as const;
  const now = at("2026-11-16T03:00:00Z");

  it("is due now when it never ran (a job that runs every few minutes)", () => {
    expect(isDue(every10, null, now)).toBe(true);
  });
  it("a DAILY job that never ran starts only within two hours after its slot, so a first scheduler call does not start every daily job at once", () => {
    // 03:00 UTC is 07:00 UAE: the 06:00 slot is 1 hour old, so the job is due now.
    expect(isDue(daily6, null, now)).toBe(true);
    // 08:00 UTC is 12:00 UAE: the slot is 6 hours old, so it waits for tomorrow's slot (06:00 UAE = 02:00 UTC).
    const late = at("2026-11-16T08:00:00Z");
    expect(isDue(daily6, null, late)).toBe(false);
    expect(nextDue(daily6, null, late).toISOString()).toBe("2026-11-17T02:00:00.000Z");
    expect(isDue(daily6, null, at("2026-11-17T02:00:01Z"))).toBe(true);
  });
  it("waits for the interval after a success", () => {
    const last = { startedAt: at("2026-11-16T02:55:00Z"), status: "SUCCEEDED" } as const;
    expect(nextDue(every10, last, now).toISOString()).toBe("2026-11-16T03:05:00.000Z");
    expect(isDue(every10, last, now)).toBe(false);
  });
  it("runs a daily job once after its slot", () => {
    const before = { startedAt: at("2026-11-15T02:00:30Z"), status: "SUCCEEDED" } as const;
    const after = { startedAt: at("2026-11-16T02:00:30Z"), status: "SUCCEEDED" } as const;
    expect(isDue(daily6, before, now)).toBe(true);
    expect(isDue(daily6, after, now)).toBe(false);
    expect(nextDue(daily6, after, now).toISOString()).toBe("2026-11-17T02:00:00.000Z");
  });
  it("retries a failed daily job after 30 minutes, not a day", () => {
    const failed = { startedAt: at("2026-11-16T02:00:00Z"), status: "FAILED" } as const;
    expect(nextDue(daily6, failed, now).toISOString()).toBe("2026-11-16T02:30:00.000Z");
  });
  it("never starts a job that is still running", () => {
    expect(isDue(every10, { startedAt: at("2026-11-16T01:00:00Z"), status: "RUNNING" }, now)).toBe(false);
  });
});

describe("retry backoff", () => {
  it("doubles the wait with each failure in a row up to four hours", () => {
    expect([1, 2, 3, 4, 5, 9].map((n) => retryDelayMinutes(n, 24 * 60))).toEqual([30, 60, 120, 240, 240, 240]);
  });
  it("starts at the job's own interval when that is shorter", () => {
    expect([1, 2, 3, 4].map((n) => retryDelayMinutes(n, 5))).toEqual([5, 10, 20, 40]);
  });
  it("is used by nextDue", () => {
    const daily6 = { kind: "daily", hourUae: 6, minute: 0 } as const;
    const failed = { startedAt: at("2026-11-16T02:00:00Z"), status: "FAILED", consecutiveFailures: 3 } as const;
    expect(nextDue(daily6, failed, at("2026-11-16T03:00:00Z")).toISOString()).toBe("2026-11-16T04:00:00.000Z");
  });
});

describe("describeSchedule", () => {
  it("reads naturally", () => {
    expect(describeSchedule({ kind: "every", minutes: 60 })).toBe("Every hour");
    expect(describeSchedule({ kind: "every", minutes: 10 })).toBe("Every 10 minutes");
    expect(describeSchedule({ kind: "daily", hourUae: 6, minute: 5 })).toBe("Daily at 06:05 UAE time");
  });
});
