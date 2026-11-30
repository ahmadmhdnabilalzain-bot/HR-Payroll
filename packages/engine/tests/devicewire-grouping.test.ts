import { describe, expect, it } from "vitest";
import {
  buildCodeResolver,
  buildShifts,
  digitsKey,
  directionOf,
  findDoubleTaps,
  isOnline,
  isWorkingHours,
  needsAlert,
  wireParamsOn,
  type Direction,
  type GroupablePunch,
} from "../src/devicewire";

const P = wireParamsOn("2026-11-15");
const OFF = 240;
/** A punch at a device-local time (offset +04:00). */
const at = (id: string, local: string, direction: Direction = null):
  GroupablePunch => ({ id, direction,
    at: Date.parse(`${local}+04:00`) / 1000 });
const shifts = (ps: GroupablePunch[]) => buildShifts(ps, OFF, P);

describe("buildShifts", () => {
  it("takes the first punch as check-in and the last as check-out", () => {
    const [s, ...rest] = shifts([at("b", "2026-11-15T12:30:00"),
      at("a", "2026-11-15T07:55:00"), at("c", "2026-11-15T17:05:00")]);
    expect(rest).toHaveLength(0);
    expect(s!.workDate).toBe("2026-11-15");
    expect(s!.checkIn).toBe(at("", "2026-11-15T07:55:00").at);
    expect(s!.checkOut).toBe(at("", "2026-11-15T17:05:00").at);
    expect(s!.punchIds).toEqual(["a", "b", "c"]);
    expect(s!.crossesMidnight).toBe(false);
  });
  it("leaves the check-out empty for a single punch", () => {
    expect(shifts([at("a", "2026-11-15T07:55:00")])[0]!.checkOut).toBeNull();
  });
  it("starts a new shift the next morning", () => {
    const s = shifts([at("a", "2026-11-15T07:00:00"),
      at("b", "2026-11-15T17:00:00"), at("c", "2026-11-16T06:55:00"),
      at("d", "2026-11-16T17:00:00")]);
    expect(s.map((x) => x.workDate)).toEqual(["2026-11-15", "2026-11-16"]);
    expect(s[1]!.punchIds).toEqual(["c", "d"]);
  });
  it("keeps a night shift across midnight on the day it started", () => {
    const s = shifts([at("a", "2026-11-15T20:00:00"),
      at("b", "2026-11-16T06:05:00"), at("c", "2026-11-16T20:02:00")]);
    expect(s).toHaveLength(2);
    expect(s[0]).toMatchObject({ workDate: "2026-11-15",
      punchIds: ["a", "b"], crossesMidnight: true });
    expect(s[1]!.workDate).toBe("2026-11-16");
  });
  it("lets a known exit close a long shift of up to 20 hours", () => {
    const s = shifts([at("a", "2026-11-15T06:00:00", "IN"),
      at("b", "2026-11-16T01:00:00", "OUT")]);
    expect(s).toHaveLength(1);
    expect(s[0]!.crossesMidnight).toBe(true);
  });
  it("does not stretch past 16 hours for a punch of unknown direction", () => {
    expect(shifts([at("a", "2026-11-15T06:00:00"),
      at("b", "2026-11-16T01:00:00")])).toHaveLength(2);
  });
  it("returns nothing for no punches", () => {
    expect(shifts([])).toEqual([]);
  });
  it("follows the pack: a shorter shift window splits the day", () => {
    const short = { ...P, maxShiftSeconds: 8 * 3600 };
    expect(buildShifts([at("a", "2026-11-15T07:00:00"),
      at("b", "2026-11-15T17:00:00")], OFF, short)).toHaveLength(2);
  });
  it("uses the device offset for the work day", () => {
    const s = buildShifts([{ id: "a", at: Date.UTC(2026, 10, 15, 21) / 1000,
      direction: null }], OFF, P);
    expect(s[0]!.workDate).toBe("2026-11-16");
  });
});

describe("findDoubleTaps", () => {
  it("flags a second punch within a minute of the previous counted one", () => {
    const taps = findDoubleTaps([at("a", "2026-11-15T07:00:00"),
      at("b", "2026-11-15T07:00:20"), at("c", "2026-11-15T07:00:50"),
      at("d", "2026-11-15T07:01:10")], P);
    expect([...taps].sort()).toEqual(["b", "c"]);
  });
});

describe("directionOf", () => {
  it("uses the device's fixed direction first", () => {
    expect(directionOf(0, { kind: "TURNSTILE", direction: "OUT" }))
      .toBe("OUT");
    expect(directionOf(null, { kind: "ATTENDANCE_TERMINAL",
      direction: "IN" })).toBe("IN");
  });
  it("reads the status on two-way turnstiles only", () => {
    const t = { kind: "TURNSTILE", direction: "BOTH" } as const;
    expect(directionOf(1, t)).toBe("OUT");
    expect(directionOf(0, t)).toBe("IN");
    expect(directionOf(4, t)).toBeNull();
    expect(directionOf(1, { kind: "ATTENDANCE_TERMINAL",
      direction: "BOTH" })).toBeNull();
  });
});

describe("buildCodeResolver", () => {
  const emps = [
    { id: "e1", code: "EMP-0042", deviceCode: null },
    { id: "e2", code: "EMP-0043", deviceCode: "900" },
    { id: "e3", code: "EMP-0007", deviceCode: null },
    { id: "e4", code: "SUB-0007", deviceCode: null },
    { id: "e5", code: "EMP-0099", deviceCode: "0042" },
  ];
  const resolve = buildCodeResolver(emps);
  it("prefers an explicit device code, ignoring leading zeros", () => {
    expect(resolve("900")?.id).toBe("e2");
    expect(resolve("42")?.id).toBe("e5");
    expect(resolve("0042")?.id).toBe("e5");
  });
  it("falls back to the digits of the employee code", () => {
    expect(buildCodeResolver([emps[0]!])("42")?.id).toBe("e1");
    expect(buildCodeResolver([emps[0]!])("0042")?.id).toBe("e1");
  });
  it("does not use the code of someone who has their own device code", () => {
    expect(resolve("43")).toBeNull();
  });
  it("refuses to guess when two codes share the digits", () => {
    expect(resolve("7")).toBeNull();
  });
  it("matches nothing for unknown or non-numeric codes", () => {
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
  const now = Date.UTC(2026, 10, 16, 6) / 1000; // Monday 10:00 at +04:00
  it("is online when seen in the last five minutes", () => {
    expect(isOnline(now - 240, now, P)).toBe(true);
    expect(isOnline(now - 360, now, P)).toBe(false);
    expect(isOnline(null, now, P)).toBe(false);
  });
  it("knows working hours in the device's offset", () => {
    expect(isWorkingHours(now, 240, P)).toBe(true);
    expect(isWorkingHours(Date.UTC(2026, 10, 16, 17) / 1000, 240, P))
      .toBe(false);
    expect(isWorkingHours(Date.UTC(2026, 10, 15, 6) / 1000, 240, P))
      .toBe(false);
  });
  it("alerts for an enabled device silent 30 minutes in working hours", () => {
    const base = { enabled: true, offsetMinutes: 240 };
    expect(needsAlert({ ...base, lastSeen: now - 31 * 60 }, now, P)).toBe(true);
    expect(needsAlert({ ...base, lastSeen: now - 600 }, now, P)).toBe(false);
    expect(needsAlert({ ...base, lastSeen: null }, now, P)).toBe(true);
    expect(needsAlert({ ...base, enabled: false, lastSeen: null }, now, P))
      .toBe(false);
    expect(needsAlert({ ...base, lastSeen: null },
      Date.UTC(2026, 10, 16, 18) / 1000, P)).toBe(false);
  });
});
