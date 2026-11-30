import { describe, expect, it } from "vitest";
import {
  staffingCheck,
  staffingScopeOf,
  staffingWouldBreach,
  type StaffingDay,
  type StaffingMinimum,
} from "../src/staffing";

const P = (id: string, roleId: string | null = null,
  shiftId: string | null = null) => ({ id, roleId, shiftId });
const day = (date: string, rostered: ReturnType<typeof P>[],
  onLeave: string[] = [], departmentId = "ops"): StaffingDay =>
  ({ date, departmentId, headcount: rostered.length, rostered, onLeave });
const dept = (min: number): StaffingMinimum => ({ departmentId: "ops",
  roleId: null, shiftId: null, min });

describe("staffingCheck", () => {
  it("flags a day below the department minimum with the short-by", () => {
    const d = day("2026-12-01", [P("a"), P("b"), P("c")], ["b", "c"]);
    const [f] = staffingCheck([d], [dept(2)]);
    expect(f).toMatchObject({ code: "BELOW_MINIMUM", date: "2026-12-01",
      scope: "department", minimum: 2, available: 1, shortBy: 1,
      headcount: 3, onLeaveIds: ["b", "c"] });
  });
  it("passes a day at the minimum", () => {
    const d = day("2026-12-01", [P("a"), P("b")], ["b"]);
    expect(staffingCheck([d], [dept(1)])).toEqual([]);
  });
  it("counts nobody rostered as below any minimum above zero", () => {
    expect(staffingCheck([day("2026-12-01", [])], [dept(2)])[0]!.shortBy)
      .toBe(2);
    expect(staffingCheck([day("2026-12-01", [])], [dept(0)])).toEqual([]);
  });
  it("applies a minimum to its own department only", () => {
    const d = day("2026-12-01", [P("a")], [], "sales");
    expect(staffingCheck([d], [dept(3)])).toEqual([]);
  });
  it("checks a role minimum on its own", () => {
    const d = day("2026-12-01", [P("a", "teller"), P("b", "teller"),
      P("c", "clerk")], ["a"]);
    const m: StaffingMinimum = { departmentId: "ops", roleId: "teller",
      shiftId: null, min: 2 };
    const [f] = staffingCheck([d], [dept(2), m]);
    expect(f).toMatchObject({ scope: "role", roleId: "teller",
      available: 1, shortBy: 1, rosteredIds: ["a", "b"] });
  });
  it("checks a shift minimum on its own", () => {
    const d = day("2026-12-01", [P("a", null, "late"), P("b", null,
      "early")]);
    const m: StaffingMinimum = { departmentId: "ops", roleId: null,
      shiftId: "late", min: 2 };
    expect(staffingCheck([d], [m])[0]).toMatchObject({ scope: "shift",
      shiftId: "late", shortBy: 1 });
  });
  it("orders by date then department and ignores bad minimums", () => {
    const out = staffingCheck([day("2026-12-02", []),
      day("2026-12-01", [])], [dept(1), { ...dept(1.5) }, dept(-1)]);
    expect(out.map((f) => f.date)).toEqual(["2026-12-01", "2026-12-02"]);
  });
  it("names the scope of a minimum", () => {
    expect(staffingScopeOf({ roleId: null, shiftId: null }))
      .toBe("department");
    expect(staffingScopeOf({ roleId: "x", shiftId: null })).toBe("role");
    expect(staffingScopeOf({ roleId: "x", shiftId: "s" })).toBe("shift");
  });
});

describe("staffingWouldBreach", () => {
  const days = [day("2026-12-01", [P("a"), P("b")]),
    day("2026-12-02", [P("a"), P("b"), P("c")]),
    day("2026-12-03", [P("b")])];
  it("flags only the dates the leave would breach", () => {
    const out = staffingWouldBreach(days, [dept(2)], { employeeId: "a",
      dates: ["2026-12-01", "2026-12-02"] });
    expect(out.map((f) => f.date)).toEqual(["2026-12-01"]);
    expect(out[0]).toMatchObject({ available: 1, shortBy: 1,
      onLeaveIds: ["a"] });
  });
  it("ignores a date the person is not rostered or already off", () => {
    expect(staffingWouldBreach(days, [dept(2)], { employeeId: "a",
      dates: ["2026-12-03"] })).toEqual([]);
    const off = [day("2026-12-01", [P("a"), P("b")], ["a"])];
    expect(staffingWouldBreach(off, [dept(2)], { employeeId: "a",
      dates: ["2026-12-01"] })).toEqual([]);
  });
  it("respects role minimums for the requester's role only", () => {
    const d = [day("2026-12-01", [P("a", "teller"), P("b", "clerk")])];
    const m: StaffingMinimum = { departmentId: "ops", roleId: "teller",
      shiftId: null, min: 1 };
    expect(staffingWouldBreach(d, [m], { employeeId: "b",
      dates: ["2026-12-01"] })).toEqual([]);
    expect(staffingWouldBreach(d, [m], { employeeId: "a",
      dates: ["2026-12-01"] })).toHaveLength(1);
  });
  it("does not change its input", () => {
    const d = [day("2026-12-01", [P("a"), P("b")])];
    const copy = JSON.stringify(d);
    staffingWouldBreach(d, [dept(2)], { employeeId: "a",
      dates: ["2026-12-01"] });
    expect(JSON.stringify(d)).toBe(copy);
  });
});
