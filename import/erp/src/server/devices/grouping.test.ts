import { describe, expect, it } from "vitest";
import {
  buildPinResolver,
  buildShifts,
  digitsKey,
  directionOf,
  findDoubleTaps,
  isOnline,
  isWorkingHours,
  needsAlert,
  type Direction,
  type GroupablePunch,
} from "./grouping";

/** A punch at a UAE local time. */
const at = (id: string, local: string, direction: Direction = null): GroupablePunch => ({
  id,
  at: new Date(`${local}+04:00`),
  direction,
});
const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

describe("buildShifts", () => {
  it("takes the first punch as check-in and the last as check-out", () => {
    const [shift, ...rest] = buildShifts([
      at("b", "2026-11-15T12:30:00"),
      at("a", "2026-11-15T07:55:00"),
      at("c", "2026-11-15T17:05:00"),
    ]);
    expect(rest).toHaveLength(0);
    expect(shift.workDate).toEqual(day("2026-11-15"));
    expect(shift.checkIn).toEqual(new Date("2026-11-15T07:55:00+04:00"));
    expect(shift.checkOut).toEqual(new Date("2026-11-15T17:05:00+04:00"));
    expect(shift.punchIds).toEqual(["a", "b", "c"]);
    expect(shift.crossesMidnight).toBe(false);
  });
  it("leaves the check-out empty for a single punch", () => {
    const [shift] = buildShifts([at("a", "2026-11-15T07:55:00")]);
    expect(shift.checkOut).toBeNull();
  });
  it("starts a new shift the next morning", () => {
    const shifts = buildShifts([
      at("a", "2026-11-15T07:00:00"),
      at("b", "2026-11-15T17:00:00"),
      at("c", "2026-11-16T06:55:00"),
      at("d", "2026-11-16T17:00:00"),
    ]);
    expect(shifts.map((s) => s.workDate)).toEqual([day("2026-11-15"), day("2026-11-16")]);
    expect(shifts[1].punchIds).toEqual(["c", "d"]);
  });
  it("keeps a night shift across midnight on the day it started", () => {
    const shifts = buildShifts([
      at("a", "2026-11-15T20:00:00"),
      at("b", "2026-11-16T06:05:00"),
      at("c", "2026-11-16T20:02:00"),
    ]);
    expect(shifts).toHaveLength(2);
    expect(shifts[0]).toMatchObject({ workDate: day("2026-11-15"), punchIds: ["a", "b"], crossesMidnight: true });
    expect(shifts[1].workDate).toEqual(day("2026-11-16"));
  });
  it("lets a known exit close a long shift of up to 20 hours", () => {
    const shifts = buildShifts([at("a", "2026-11-15T06:00:00", "IN"), at("b", "2026-11-16T01:00:00", "OUT")]);
    expect(shifts).toHaveLength(1);
    expect(shifts[0].crossesMidnight).toBe(true);
  });
  it("does not stretch past 16 hours for a punch of unknown direction", () => {
    const shifts = buildShifts([at("a", "2026-11-15T06:00:00"), at("b", "2026-11-16T01:00:00")]);
    expect(shifts).toHaveLength(2);
  });
  it("returns nothing for no punches", () => {
    expect(buildShifts([])).toEqual([]);
  });
});

describe("findDoubleTaps", () => {
  it("flags a second punch within a minute of the previous counted one", () => {
    const taps = findDoubleTaps([
      at("a", "2026-11-15T07:00:00"),
      at("b", "2026-11-15T07:00:20"),
      at("c", "2026-11-15T07:00:50"),
      at("d", "2026-11-15T07:01:10"),
    ]);
    expect([...taps].sort()).toEqual(["b", "c"]);
  });
});

describe("directionOf", () => {
  it("uses the device's fixed direction first", () => {
    expect(directionOf(0, { kind: "TURNSTILE", direction: "OUT" })).toBe("OUT");
    expect(directionOf(null, { kind: "ATTENDANCE_TERMINAL", direction: "IN" })).toBe("IN");
  });
  it("reads the status on two-way turnstiles only", () => {
    expect(directionOf(1, { kind: "TURNSTILE", direction: "BOTH" })).toBe("OUT");
    expect(directionOf(0, { kind: "TURNSTILE", direction: "BOTH" })).toBe("IN");
    expect(directionOf(4, { kind: "TURNSTILE", direction: "BOTH" })).toBeNull();
    expect(directionOf(1, { kind: "ATTENDANCE_TERMINAL", direction: "BOTH" })).toBeNull();
  });
});

describe("buildPinResolver", () => {
  const employees = [
    { id: "e1", code: "EMP-0042", devicePin: null },
    { id: "e2", code: "EMP-0043", devicePin: "900" },
    { id: "e3", code: "EMP-0007", devicePin: null },
    { id: "e4", code: "SUB-0007", devicePin: null },
    { id: "e5", code: "EMP-0099", devicePin: "0042" },
  ];
  const resolve = buildPinResolver(employees);
  it("prefers an explicit device PIN, ignoring leading zeros", () => {
    expect(resolve("900")?.id).toBe("e2");
    expect(resolve("42")?.id).toBe("e5");
    expect(resolve("0042")?.id).toBe("e5");
  });
  it("falls back to the digits of the employee code", () => {
    expect(buildPinResolver([employees[0]])("42")?.id).toBe("e1");
    expect(buildPinResolver([employees[0]])("0042")?.id).toBe("e1");
  });
  it("does not use the code of an employee who has their own PIN", () => {
    expect(resolve("43")).toBeNull();
  });
  it("refuses to guess when two codes share the digits", () => {
    expect(resolve("7")).toBeNull();
  });
  it("matches nothing for unknown or non-numeric PINs", () => {
    expect(resolve("12345")).toBeNull();
    expect(resolve("A42")).toBeNull();
  });
  it("reads digits", () => {
    expect(digitsKey("EMP-0042")).toBe("42");
    expect(digitsKey("000")).toBe("0");
    expect(digitsKey("ABC")).toBeNull();
  });
});

describe("monitoring", () => {
  const now = new Date("2026-11-16T06:00:00Z"); // Monday 10:00 in the UAE
  it("is online when seen in the last five minutes", () => {
    expect(isOnline(new Date(now.getTime() - 4 * 60_000), now)).toBe(true);
    expect(isOnline(new Date(now.getTime() - 6 * 60_000), now)).toBe(false);
    expect(isOnline(null, now)).toBe(false);
  });
  it("knows working hours in the device's zone", () => {
    expect(isWorkingHours(now, 240)).toBe(true);
    expect(isWorkingHours(new Date("2026-11-16T17:00:00Z"), 240)).toBe(false); // 21:00
    expect(isWorkingHours(new Date("2026-11-15T06:00:00Z"), 240)).toBe(false); // Sunday
  });
  it("alerts for an enabled device silent for 30 minutes during working hours", () => {
    const base = { enabled: true, timeZoneOffsetMinutes: 240 };
    expect(needsAlert({ ...base, lastSeenAt: new Date(now.getTime() - 31 * 60_000) }, now)).toBe(true);
    expect(needsAlert({ ...base, lastSeenAt: new Date(now.getTime() - 10 * 60_000) }, now)).toBe(false);
    expect(needsAlert({ ...base, lastSeenAt: null }, now)).toBe(true);
    expect(needsAlert({ ...base, enabled: false, lastSeenAt: null }, now)).toBe(false);
    expect(needsAlert({ ...base, lastSeenAt: null }, new Date("2026-11-16T18:00:00Z"))).toBe(false);
  });
});
