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
  gapReason: null, geoOutcome: null, geoFlagged: false });

const consent: ClockAction = { type: "clock-consent", employeeId: who,
  agreed: true, on: date, noticeVersion: 1 };

const started = (): ClockSlice => run(CLOCK_INITIAL, consent);

describe("clock geofence state", () => {
  it("starts with one refusal setting, off, and the demo fix", () => {
    const g = CLOCK_INITIAL.clockGeo;
    expect(g).toEqual({ demoFix: "hq-inside", refuseOutside: false });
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

  it("geo-refuse sets the one company setting, on and back off", () => {
    const on = run(CLOCK_INITIAL, { type: "geo-refuse", on: true,
      by: "HR", when: date });
    expect(on.clockGeo.refuseOutside).toBe(true);
    const off = run(on, { type: "geo-refuse", on: false, by: "HR",
      when: date });
    expect(off.clockGeo.refuseOutside).toBe(false);
  });

  it("geo-review sets the verdict on that event only", () => {
    const s = run(started(), { type: "clock-event",
      draft: draft("in", 480) }, { type: "clock-event",
      draft: draft("out", 1000) });
    const [out, inn] = [s.clockEvents[0]!, s.clockEvents[1]!];
    const r = run(s, { type: "geo-review", eventId: out.id,
      verdict: "query", by: "Manager", on: date });
    expect(r.clockEvents[0]!.review).toEqual({ verdict: "query",
      by: "Manager", on: date });
    expect(r.clockEvents[1]!.id).toBe(inn.id);
    expect(r.clockEvents[1]!.review).toBeNull();
    const again = run(r, { type: "geo-review", eventId: out.id,
      verdict: "looks-right", by: "Manager", on: date });
    expect(again.clockEvents[0]!.review?.verdict).toBe("looks-right");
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
    expect(e.review).toBeNull();
    expect(e.geoOutcome).toBeNull();
    expect(e.geoFlagged).toBe(false);
    expect(e.override).toBeNull();
    expect(e.undone).toBe(false);
    expect(e.placeId).toBeNull();
    expect(e.minute).toBe(480);
  });
});
