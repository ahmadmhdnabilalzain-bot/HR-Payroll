import { describe, expect, it } from "vitest";
import type { ClockKind } from "@payroll/time-client/clock";
import { FEATURE_SWITCH_INITIAL, reduceFeatureSwitch }
  from "../../src/feature-switch/state";
import {
  CLOCK_INITIAL,
  reduceClock,
  type ClockAction,
  type ClockDraft,
  type ClockSlice,
} from "../../src/demo/clock-state";

const who = "emp-1";
const date = "2026-12-01";

const run = (s: ClockSlice, ...a: ClockAction[]): ClockSlice =>
  a.reduce((x, y) => reduceClock(x, y), s);

const draft = (kind: ClockKind, minute: number): ClockDraft => ({
  employeeId: who, date, kind, minute, madeMs: 1000, via: "phone",
  placeId: null, placeName: null, away: false, awayReason: null,
  distanceBand: null, accuracyM: null, photoRef: null, gaps: [],
  gapReason: null, geoRule: null, geoOutcome: null, geoFlagged: false });

const consent: ClockAction = { type: "clock-consent", employeeId: who,
  agreed: true, on: date, noticeVersion: 1 };

const started = (): ClockSlice => run(CLOCK_INITIAL, consent);

describe("clock geofence state", () => {
  it("starts off with the three default rules", () => {
    const g = CLOCK_INITIAL.clockGeo;
    expect(g.rules.length).toBe(3);
    expect(g.demoFix).toBe("hq-inside");
    expect(g.rules).toEqual([
      { placeId: "hq-abu-dhabi", rule: "block", people: "all",
        shifts: "all" },
      { placeId: "br-khalidiya", rule: "reason", people: "branch",
        shifts: "all" },
      { placeId: "br-al-ain", rule: "flag", people: "all",
        shifts: "all" },
    ]);
  });

  it("the geofence switch is a feature switch: on and back off", () => {
    const set = (on: boolean) => reduceFeatureSwitch(FEATURE_SWITCH_INITIAL,
      { type: "feature-switch", feature: "geofence", on, by: "HR",
        role: "hr", at: date });
    expect(set(true).featureOn.geofence).toBe(true);
    const off = reduceFeatureSwitch(set(true), { type: "feature-switch",
      feature: "geofence", on: false, by: "HR", role: "hr", at: date });
    expect(off.featureOn.geofence).toBe(false);
  });

  it("geo-rule replaces the rule for that placeId only", () => {
    const s = run(CLOCK_INITIAL, { type: "geo-rule", by: "HR",
      when: date, rule: { placeId: "br-al-ain", rule: "block",
        people: "hq", shifts: "day" } });
    expect(s.clockGeo.rules).toHaveLength(3);
    expect(s.clockGeo.rules[2]).toEqual({ placeId: "br-al-ain",
      rule: "block", people: "hq", shifts: "day" });
    expect(s.clockGeo.rules[0]).toEqual(CLOCK_INITIAL.clockGeo.rules[0]);
    expect(s.clockGeo.rules[1]).toEqual(CLOCK_INITIAL.clockGeo.rules[1]);
  });

  it("geo-demo-fix sets the demo fix", () => {
    const s = run(CLOCK_INITIAL, { type: "geo-demo-fix",
      demoFix: "hq-180m" });
    expect(s.clockGeo.demoFix).toBe("hq-180m");
  });

  it("geo-override sets the override on the matching event", () => {
    const s = run(started(), { type: "clock-event",
      draft: draft("in", 480) });
    const id = s.clockEvents[0]!.id;
    const o = run(s, { type: "geo-override", eventId: id,
      note: "  Site visit agreed  ", by: "HR", on: date });
    expect(o.clockEvents[0]!.override).toEqual({ note: "Site visit agreed",
      by: "HR", on: date });
  });

  it("geo-override is a no-op on an empty note", () => {
    const s = run(started(), { type: "clock-event",
      draft: draft("in", 480) });
    const id = s.clockEvents[0]!.id;
    const o = run(s, { type: "geo-override", eventId: id, note: "   ",
      by: "HR", on: date });
    expect(o).toBe(s);
    expect(o.clockEvents[0]!.override).toBeNull();
  });

  it("geo-override keeps at most 200 characters", () => {
    const s = run(started(), { type: "clock-event",
      draft: draft("in", 480) });
    const id = s.clockEvents[0]!.id;
    const o = run(s, { type: "geo-override", eventId: id,
      note: "x".repeat(260), by: "HR", on: date });
    expect(o.clockEvents[0]!.override?.note).toHaveLength(200);
  });

  it("with geofence off a clock-event keeps the existing fields", () => {
    const s = run(started(), { type: "clock-event",
      draft: draft("in", 480) });
    const e = s.clockEvents[0]!;
    expect(s.clockGeo.refuseOutside).toBe(false);
    expect(e.geoRule).toBeNull();
    expect(e.geoOutcome).toBeNull();
    expect(e.geoFlagged).toBe(false);
    expect(e.override).toBeNull();
    expect(e.undone).toBe(false);
    expect(e.placeId).toBeNull();
    expect(e.minute).toBe(480);
  });
});
