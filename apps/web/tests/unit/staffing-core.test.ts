import { beforeAll, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadTimeSource } from "../../src/demo/data/time-load";
import { auditFor } from "../../src/demo/audit-actions";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { isReachable } from "../../src/nav/registry";
import { AREAS } from "../../src/staffing/areas";
import {
  mayReadStaffing,
  monthDates,
  scopeOf,
  shiftMonth,
  staffingBreachFor,
  staffingDays,
  staffingFlagsFor,
} from "../../src/staffing/calc";
import module from "../../src/staffing/module";
import {
  cleanMinimums,
  staffingSettingOf,
  type MinimumRow,
} from "../../src/staffing/state";
import { WORDS, say, type WordKey } from "../../src/staffing/words";

const d = buildDemoSource().at({});
const TODAY = d.people.asOf;
const YM = TODAY.slice(0, 7);

beforeAll(async () => { await loadTimeSource(); }, 60000);

const as = (role: Role, more: Partial<DemoState> = {}): DemoState =>
  ({ ...INITIAL, role, ...more });
const dept = d.people.person(personFor(d, "manager"))!.departmentId;
const everyone = (min: number): MinimumRow[] =>
  d.people.departments().map((x) => ({ departmentId: x.id, roleKey: null,
    min }));
const save = (s: DemoState, enabled: boolean, rows: MinimumRow[]):
  DemoState => reduce(s, { type: "stf-save", by: "hr-1", on: TODAY,
    enabled, minimums: rows });

describe("the setting", () => {
  it("does not change existing figures: no minimum, no flag", () => {
    expect(INITIAL.staffingVersions).toEqual([]);
    expect(staffingSettingOf(INITIAL)).toEqual({ enabled: true,
      minimums: [] });
    expect(staffingFlagsFor(d, as("hr"), YM)).toEqual([]);
    expect(staffingBreachFor(as("hr"), { employeeId: personFor(d,
      "employee"), startDate: TODAY, endDate: TODAY }, d)).toEqual([]);
  });
  it("saves versions, newest last, never edited in place", () => {
    const one = save(as("hr"), true, everyone(1));
    const two = save(one, false, []);
    expect(two.staffingVersions.map((v) => v.version)).toEqual([1, 2]);
    expect(two.staffingVersions[0]!.enabled).toBe(true);
    expect(staffingSettingOf(two).enabled).toBe(false);
  });
  it("cleans rows: whole numbers, one per department and role", () => {
    const rows = cleanMinimums([
      { departmentId: "a", roleKey: null, min: 2 },
      { departmentId: "a", roleKey: null, min: 3 },
      { departmentId: "a", roleKey: "x", min: 1.5 },
      { departmentId: "b", roleKey: "x", min: -1 },
      { departmentId: "b", roleKey: "x", min: 501 }]);
    expect(rows).toEqual([{ departmentId: "a", roleKey: null, min: 3 }]);
  });
});

describe("the check on the demo's leave and roster", () => {
  it("flags every working day when the minimum is out of reach", () => {
    const s = save(as("hr"), true, everyone(500));
    const flags = staffingFlagsFor(d, s, YM);
    expect(flags.length).toBeGreaterThan(0);
    expect(flags.every((f) => f.code === "BELOW_MINIMUM" &&
      f.shortBy === 500 - f.available)).toBe(true);
    expect(flags.map((f) => f.date)).toEqual(flags.map((f) => f.date)
      .sort());
  });
  it("flags nothing at a minimum of zero", () => {
    expect(staffingFlagsFor(d, save(as("hr"), true, everyone(0)), YM))
      .toEqual([]);
  });
  it("shows a manager their own department only", () => {
    const s = save(as("manager"), true, everyone(500));
    const flags = staffingFlagsFor(d, s, YM);
    expect(flags.length).toBeGreaterThan(0);
    expect(new Set(flags.map((f) => f.departmentId))).toEqual(
      new Set([dept]));
    expect([...scopeOf(d, as("manager"))!]).toEqual([dept]);
  });
  it("shows the employee and the IT manager nothing", () => {
    for (const r of ["employee", "it"] as const) {
      const s = save(as(r), true, everyone(500));
      expect(staffingFlagsFor(d, s, YM)).toEqual([]);
      expect(mayReadStaffing(r)).toBe(false);
    }
  });
  it("is the same on a second run (pure)", () => {
    const s = save(as("hr"), true, everyone(500));
    expect(staffingFlagsFor(d, s, YM)).toEqual(staffingFlagsFor(d, s, YM));
  });
  it("counts booked leave and rostered people per day", () => {
    const dates = monthDates(YM);
    const days = staffingDays(d, as("hr"), dates[0]!, dates.at(-1)!);
    expect(days.length).toBeGreaterThan(0);
    for (const x of days) {
      expect(x.onLeave.every((id) => x.rostered.some((p) => p.id === id)))
        .toBe(true);
      expect(x.rostered.length).toBeLessThanOrEqual(x.headcount);
    }
  });
  it("walks months without a clock", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(monthDates("2026-02")).toHaveLength(28);
  });
});

describe("the port for the leave request sheet", () => {
  it("warns on days a request would take the department below", () => {
    const days = staffingDays(d, as("hr"), TODAY, `${YM}-28`.replace(
      YM, shiftMonth(YM, 1)), new Set([dept]));
    const pick = days.find((x) => x.rostered.length > 1)!;
    const who = pick.rostered.find((p) => !pick.onLeave.includes(p.id))!;
    const s = save(as("hr"), true, [{ departmentId: dept, roleKey: null,
      min: pick.rostered.length - pick.onLeave.length }]);
    const out = staffingBreachFor(s, { employeeId: who.id,
      startDate: pick.date, endDate: pick.date }, d);
    expect(out.map((f) => f.date)).toEqual([pick.date]);
    expect(out[0]!.onLeaveIds).toContain(who.id);
  });
  it("is quiet while the check is off", () => {
    expect(staffingBreachFor(save(as("hr"), false, everyone(500)),
      { employeeId: personFor(d, "employee"), startDate: TODAY,
        endDate: TODAY }, d)).toEqual([]);
  });
});

describe("audit, areas, words", () => {
  it("writes one line without a name or a number of people", () => {
    const a = auditFor({ type: "stf-save", by: "x", on: TODAY,
      enabled: true, minimums: everyone(7) }, as("hr"), d);
    const text = JSON.stringify(a);
    expect(text).toContain("version 1");
    expect(text).toContain("staffing minimums");
    expect(text).not.toMatch(/\b7\b/);
  });
  it("registers its slice, section and two areas", () => {
    expect(module.id).toBe("staffing");
    expect(module.sections).toEqual(["staffing"]);
    expect(AREAS.map((a) => a.id)).toEqual(["time.staffing",
      "setup.staffing"]);
    expect(AREAS.every((a) => !(a.roles ?? []).includes("it"))).toBe(true);
    expect(AREAS.find((a) => a.id === "setup.staffing")!.noIt).toBe(true);
  });
  it("is reachable for HR and a manager, never for IT or staff", () => {
    const time = AREAS[0]!;
    expect(isReachable(time, "hr")).toBe(true);
    expect(isReachable(time, "manager")).toBe(true);
    expect(isReachable(time, "it")).toBe(false);
    expect(isReachable(time, "employee")).toBe(false);
  });
  it("has every word in English and Arabic with the same placeholders",
    () => {
      const holes = (x: string): string[] => (x.match(/\{\w+\}/g) ?? [])
        .sort();
      for (const k of Object.keys(WORDS) as WordKey[]) {
        const w = WORDS[k];
        expect(w.en.length, k).toBeGreaterThan(0);
        expect(w.ar.length, k).toBeGreaterThan(0);
        expect(holes(w.ar), k).toEqual(holes(w.en));
        expect(/approved/i.test(w.en), k).toBe(false);
        expect(/[؀-ۿ]/.test(w.ar), k).toBe(true);
      }
      expect(say("ar", "count", { count: 3, month: "x" })).toContain("3");
    });
});
