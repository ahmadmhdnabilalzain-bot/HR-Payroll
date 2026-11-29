import { describe, expect, it } from "vitest";
import {
  breakMinutes,
  distanceM,
  drain,
  extraMinutes,
  flagsFor,
  geofence,
  indicatorBar,
  mayDo,
  mayTakePhoto,
  needsFlag,
  photoLabel,
  spansOf,
  wantsLocation,
  wantsPhoto,
  mayReadLocation,
  nextKinds,
  phaseOf,
  trackingOn,
  undoOpen,
  undoSecondsLeft,
  waiting,
  workedMinutes,
  type ClockKind,
  type Place,
  type TimedEvent,
  type TrackingSession,
} from "../src/clock";

const HQ: Place = { id: "hq", name: "Head office", lat: 24.4539,
  lng: 54.3773, radiusM: 150 };
const BR: Place = { id: "br", name: "Branch", lat: 24.4667, lng: 54.3667,
  radiusM: 150 };
const kinds = (...k: ClockKind[]) => k.map((kind) => ({ kind }));

describe("clock order", () => {
  it("walks in, break, back, out and then stops", () => {
    expect(phaseOf([])).toBe("not-in");
    expect(phaseOf(kinds("in"))).toBe("working");
    expect(phaseOf(kinds("in", "break-start"))).toBe("on-break");
    expect(phaseOf(kinds("in", "break-start", "break-end"))).toBe("working");
    expect(phaseOf(kinds("in", "out"))).toBe("done");
    expect(nextKinds("done")).toEqual([]);
  });

  it("refuses an event out of order", () => {
    expect(mayDo("not-in", "out")).toBe(false);
    expect(mayDo("working", "break-end")).toBe(false);
    expect(mayDo("on-break", "out")).toBe(false);
    expect(phaseOf(kinds("out", "in"))).toBe("working");
  });
});

describe("minutes", () => {
  const day: TimedEvent[] = [{ kind: "in", minute: 480 },
    { kind: "break-start", minute: 720 }, { kind: "break-end", minute: 780 },
    { kind: "out", minute: 1050 }];
  it("subtracts the break", () => {
    expect(workedMinutes(day, 1100)).toBe(240 + 270);
    expect(breakMinutes(day, 1100)).toBe(60);
  });
  it("lists the closed spans for the day sheet", () => {
    expect(spansOf(day)).toEqual([{ start: 480, end: 720 },
      { start: 780, end: 1050 }]);
    expect(spansOf(day.slice(0, 1))).toEqual([]);
  });
  it("counts an open day and an open break up to now", () => {
    expect(workedMinutes(day.slice(0, 1), 500)).toBe(20);
    expect(workedMinutes(day.slice(0, 2), 900)).toBe(240);
    expect(breakMinutes(day.slice(0, 2), 750)).toBe(30);
  });
});

describe("geofence", () => {
  it("is at a site inside the radius", () => {
    const g = geofence({ lat: 24.4540, lng: 54.3774, accuracyM: 10 },
      [BR, HQ]);
    expect(g.kind).toBe("at");
    if (g.kind === "at") expect(g.place.id).toBe("hq");
  });
  it("is away outside every radius and names the nearest", () => {
    const g = geofence({ lat: 24.5, lng: 54.5, accuracyM: 10 }, [HQ, BR]);
    expect(g.kind).toBe("away");
    if (g.kind === "away") expect(g.distanceM).toBeGreaterThan(150);
  });
  it("is unknown with no reading or no sites", () => {
    expect(geofence(null, [HQ]).kind).toBe("unknown");
    expect(geofence({ lat: 1, lng: 1, accuracyM: 1 }, []).kind)
      .toBe("unknown");
  });
  it("measures about 111 km to one degree of latitude", () => {
    const d = distanceM({ lat: 0, lng: 0 }, { lat: 1, lng: 0 });
    expect(Math.round(d / 1000)).toBe(111);
  });
});

describe("consent gate", () => {
  const all = { policyAllows: true, noticeSeen: true,
    locationConsent: true };
  it("reads location at clock-in and clock-out when all three hold", () => {
    expect(mayReadLocation(all, "in")).toBe(true);
    expect(mayReadLocation(all, "out")).toBe(true);
  });
  it("never reads on a break, whatever is agreed", () => {
    expect(mayReadLocation(all, "break-start")).toBe(false);
    expect(mayReadLocation(all, "break-end")).toBe(false);
  });
  it("needs the policy, the notice and the person's choice", () => {
    for (const k of ["policyAllows", "noticeSeen", "locationConsent"] as
      const) {
      expect(mayReadLocation({ ...all, [k]: false }, "in")).toBe(false);
    }
  });
});

describe("late and early", () => {
  const shift = { start: 480, end: 1020 };
  it("flags past the grace, from the shift start", () => {
    expect(flagsFor(shift, 15, 495, 1020).lateMinutes).toBe(0);
    expect(flagsFor(shift, 15, 496, 1020).lateMinutes).toBe(16);
    expect(flagsFor(shift, 15, 518, null).lateMinutes).toBe(38);
  });
  it("flags leaving early past the grace", () => {
    expect(flagsFor(shift, 15, 480, 1005).earlyMinutes).toBe(0);
    expect(flagsFor(shift, 15, 480, 960).earlyMinutes).toBe(60);
  });
  it("flags nothing with no shift", () => {
    expect(flagsFor(null, 15, 600, 700)).toEqual({ lateMinutes: 0,
      earlyMinutes: 0 });
  });
  it("counts time after the shift end as extra", () => {
    expect(extraMinutes(1020, 1100)).toBe(80);
    expect(extraMinutes(1020, 1000)).toBe(0);
  });
});

describe("offline queue", () => {
  const q = [{ id: "a", sent: false }, { id: "b", sent: true },
    { id: "c", sent: false }];
  it("keeps events waiting while offline", () => {
    expect(waiting(drain(q, false))).toBe(2);
  });
  it("sends every waiting event once online", () => {
    expect(waiting(drain(q, true))).toBe(0);
    expect(drain(q, true).map((x) => x.id)).toEqual(["a", "b", "c"]);
  });
});

describe("undo window", () => {
  it("is open for two minutes and then shut", () => {
    expect(undoOpen(1000, 1000)).toBe(true);
    expect(undoOpen(1000, 1000 + 120000)).toBe(true);
    expect(undoOpen(1000, 1000 + 120001)).toBe(false);
  });
  it("counts the seconds left", () => {
    expect(undoSecondsLeft(0, 30000)).toBe(90);
    expect(undoSecondsLeft(0, 500000)).toBe(0);
  });
});

describe("capture mode", () => {
  const base = { mode: "photo" as const, noticeSeen: true, agreed: true };
  it("takes a photo at clock-in and clock-out only", () => {
    expect(mayTakePhoto(base, "in")).toBe(true);
    expect(mayTakePhoto(base, "out")).toBe(true);
    expect(mayTakePhoto(base, "break-start")).toBe(false);
  });
  it("takes none when off, unseen or not agreed", () => {
    expect(mayTakePhoto({ ...base, mode: "off" }, "in")).toBe(false);
    expect(mayTakePhoto({ ...base, noticeSeen: false }, "in")).toBe(false);
    expect(mayTakePhoto({ ...base, agreed: false }, "in")).toBe(false);
  });
  it("wants a place only in the third mode", () => {
    expect(wantsPhoto("off")).toBe(false);
    expect(wantsLocation("photo")).toBe(false);
    expect(wantsLocation("photo+location")).toBe(true);
  });
  it("flags any gap and labels the picture", () => {
    expect(needsFlag([])).toBe(false);
    expect(needsFlag(["no-camera"])).toBe(true);
    expect(photoLabel("08:02", "Head office", false))
      .toBe("08:02 | Head office");
    expect(photoLabel("08:02", "Head office", true))
      .toBe("08:02 (device time) | Head office");
  });
});

describe("tracking indicator", () => {
  const s = (o: Partial<TrackingSession>): TrackingSession =>
    ({ consented: true, phase: "working", paused: false, ...o });
  it("shows the plain words whenever tracking is on", () => {
    for (const phase of ["not-in", "working", "on-break", "done"] as const) {
      for (const paused of [false, true]) {
        for (const consented of [false, true]) {
          const x = s({ phase, paused, consented });
          if (trackingOn(x)) {
            expect(indicatorBar(x)).toEqual({ visible: true,
              text: "Time tracking is on", action: "pause" });
          }
        }
      }
    }
  });
  it("is off before consent, when done, or on a break", () => {
    expect(trackingOn(s({ consented: false }))).toBe(false);
    expect(trackingOn(s({ phase: "done" }))).toBe(false);
    expect(trackingOn(s({ phase: "on-break" }))).toBe(false);
    expect(indicatorBar(s({ consented: false })).visible).toBe(false);
  });
  it("says paused, with a way to resume", () => {
    expect(indicatorBar(s({ paused: true }))).toEqual({ visible: true,
      text: "Time tracking is paused", action: "resume" });
  });
});
