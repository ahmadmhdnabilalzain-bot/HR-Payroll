import { describe, expect, it } from "vitest";
import { checkClash, type ClashRules } from "../../src/intel/ops/clash";
import { clashRulesOf } from "../../src/intel/ops/source";
import { ctx, d, start, withSet } from "../helpers/ops";

const rules = (p: Partial<ClashRules> = {}): ClashRules => ({
  holidays: [], ramadan: null, ramadanCut: 120, dayEnd: "17:00",
  prayer: { on: false, start: "", end: "" }, leave: [], ...p });

describe("the clash checker", () => {
  it("says nothing without a company record", () => {
    expect(checkClash({ date: "2026-12-02", start: "12:00", end: "13:00",
      kind: "meeting", who: ["emp-017"] }, rules())).toEqual([]);
  });
  it("warns on an entered holiday and names its source", () => {
    const w = checkClash({ date: "2026-12-02", kind: "deadline" }, rules({
      holidays: [{ date: "2026-12-02", name: "Holiday", source: "MOHRE" }] }));
    expect(w.map((x) => x.rule)).toEqual(["holiday"]);
    expect(w[0]!.source).toContain("MOHRE");
  });
  it("warns in Ramadan only when the item ends after the cut day", () => {
    const r = rules({ ramadan: { from: "2027-02-08", to: "2027-03-09" } });
    const late = checkClash({ date: "2027-02-10", start: "15:00",
      end: "16:30", kind: "meeting" }, r);
    expect(late[0]!.rule).toBe("ramadan");
    expect(late[0]!.words).toContain("15:00");
    expect(checkClash({ date: "2027-02-10", start: "10:00", end: "11:00",
      kind: "meeting" }, r)).toEqual([]);
    expect(checkClash({ date: "2027-04-10", start: "15:00", end: "16:30",
      kind: "meeting" }, r)).toEqual([]);
  });
  it("follows the cut it is given (the pack)", () => {
    const r = rules({ ramadan: { from: "2027-02-08", to: "2027-03-09" },
      ramadanCut: 60 });
    const ask = { date: "2027-02-10", start: "15:00", end: "15:30",
      kind: "meeting" as const };
    expect(checkClash(ask, r)).toEqual([]);
    expect(checkClash(ask, { ...r, ramadanCut: 120 })).toHaveLength(1);
  });
  it("warns on a Friday only inside the company's own window", () => {
    const r = rules({ prayer: { on: true, start: "12:30", end: "13:30" } });
    // 2026-12-04 is a Friday.
    expect(checkClash({ date: "2026-12-04", start: "13:00", end: "14:00",
      kind: "meeting" }, r).map((x) => x.rule)).toEqual(["friday-prayer"]);
    expect(checkClash({ date: "2026-12-04", start: "14:00", end: "15:00",
      kind: "meeting" }, r)).toEqual([]);
    expect(checkClash({ date: "2026-12-03", start: "13:00", end: "14:00",
      kind: "meeting" }, r)).toEqual([]);
    expect(checkClash({ date: "2026-12-04", start: "13:00", end: "14:00",
      kind: "meeting" }, rules({ prayer: { on: false, start: "12:30",
        end: "13:30" } }))).toEqual([]);
  });
  it("lists people on booked leave", () => {
    const w = checkClash({ date: "2026-11-10", kind: "meeting",
      who: ["emp-017", "emp-018"] }, rules({ leave: [{ employeeId: "emp-017",
      startDate: "2026-11-09", endDate: "2026-11-12" }] }));
    expect(w).toHaveLength(1);
    expect(w[0]!.people).toEqual(["emp-017"]);
  });
});

describe("the rules built from the company", () => {
  it("reads the Ramadan cut from the engine pack (two hours)", () => {
    expect(d.intelOps.ramadanCut("2027-02-10")).toBe(120);
  });
  it("starts with only the entered holidays and no prayer window", () => {
    const r = clashRulesOf(ctx(start()));
    expect(r.holidays.map((h) => h.date)).toEqual(["2026-12-02",
      "2026-12-03"]);
    expect(r.prayer.on).toBe(false);
    expect(r.ramadan).toBeNull();
  });
  it("takes a holiday off when HR removes it", () => {
    const s = withSet(start(), { holidayDrop: ["hol-1"] });
    expect(clashRulesOf(ctx(s)).holidays.map((h) => h.id)).toEqual(["hol-2"]);
  });
});
