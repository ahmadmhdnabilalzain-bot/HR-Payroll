import { describe, expect, it } from "vitest";
import { clockPlaces } from "@payroll/demo-data";
import { CLOCK_INITIAL, type GeoSiteRule } from "../../src/demo/clock-state";
import { demoFixToFix } from "../../src/clock/demo-fix";
import {
  checkAgainst,
  ruleApplies,
  shiftKindOf,
  sitePlan,
  type GeoWho,
} from "../../src/clock/geo-rules";

const places = clockPlaces();
const rules = CLOCK_INITIAL.clockGeo.rules;
const hqPerson: GeoWho = { homeBase: "hq", shift: "day" };
const branchPerson: GeoWho = { homeBase: "branch", shift: "late-night" };

const rule = (p: Partial<GeoSiteRule>): GeoSiteRule => ({
  placeId: "hq-abu-dhabi", rule: "block", people: "all", shifts: "all",
  ...p });

describe("geofence rules for one person", () => {
  it("people by home base, shifts by the day", () => {
    expect(ruleApplies(rule({ people: "hq" }), hqPerson)).toBe(true);
    expect(ruleApplies(rule({ people: "branch" }), hqPerson)).toBe(false);
    expect(ruleApplies(rule({ shifts: "day" }), branchPerson)).toBe(false);
    expect(ruleApplies(rule({ shifts: "late-night" }), branchPerson))
      .toBe(true);
  });

  it("a rest day has no shift, so only all-shift rules apply", () => {
    const rest: GeoWho = { homeBase: "hq", shift: null };
    expect(ruleApplies(rule({ shifts: "day" }), rest)).toBe(false);
    expect(ruleApplies(rule({ shifts: "all" }), rest)).toBe(true);
  });

  it("a shift starting from 11:00 is late-night; a rest day has none", () => {
    expect(shiftKindOf(480, true)).toBe("day");
    expect(shiftKindOf(660, true)).toBe("late-night");
    expect(shiftKindOf(1320, true)).toBe("late-night");
    expect(shiftKindOf(480, false)).toBeNull();
  });
});

describe("checking a clock-in against the applicable sites", () => {
  it("head office staff at 180 m: outside head office, block rule", () => {
    const plan = sitePlan(places, rules, hqPerson);
    const c = checkAgainst(demoFixToFix("hq-180m", places), plan);
    expect(c).toMatchObject({ placeId: "hq-abu-dhabi",
      placeName: "Head office", rule: "block", outcome: "outside",
      accuracyM: 15 });
    expect(c?.placement).toEqual({ kind: "outside", distanceM: 180 });
  });

  it("branch staff inside Khalidiya: inside, the branch rule", () => {
    const plan = sitePlan(places, rules, branchPerson);
    const c = checkAgainst(demoFixToFix("branch-inside", places), plan);
    expect(c).toMatchObject({ placeId: "br-khalidiya", rule: "reason",
      outcome: "inside" });
  });

  it("no reading gives outcome none for the nearest applicable site", () => {
    const plan = sitePlan(places, rules, branchPerson);
    const c = checkAgainst(demoFixToFix("denied", places), plan);
    expect(c?.outcome).toBe("none");
    expect(c?.accuracyM).toBeNull();
  });

  it("no applicable site gives no check at all", () => {
    const plan = sitePlan(places, [], hqPerson);
    expect(checkAgainst(demoFixToFix("hq-inside", places), plan)).toBeNull();
  });
});
