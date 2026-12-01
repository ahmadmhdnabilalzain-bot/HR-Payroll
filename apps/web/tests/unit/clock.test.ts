import { describe, expect, it } from "vitest";
import { indicatorBar, type ClockKind } from "@payroll/time-client/clock";
import { captureOnce } from "../../src/clock/flow";
import { clockAlert } from "../../src/clock/item";
import {
  alertsToday,
  captureRules,
  dayView,
  liveRow,
  mayOpenPhoto,
  parseAlert,
  sessionOf,
  todayOf,
} from "../../src/clock/model";
import { DeviceError, memoryFileService, type CameraSession }
  from "../../src/clock/ports";
import type { ClockDraft } from "../../src/demo/clock-state";
import { buildDemoData } from "../../src/demo/data/adapter";
import { buildTimeSource } from "../../src/demo/data/time";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { presenceRows } from "../../src/ops/model";

const d = buildDemoData();
const t = buildTimeSource().data;
const date = todayOf(d);
const jose = personFor(d, "employee");
const as = (role: Role, more: Partial<DemoState> = {}): DemoState =>
  ({ ...INITIAL, role, ...more });
const run = (s: DemoState, ...a: Action[]): DemoState =>
  a.reduce((x, y) => reduce(x, y), s);

const draft = (kind: ClockKind, minute: number, o: Partial<ClockDraft> = {})
  : ClockDraft => ({ employeeId: jose, date, kind, minute, madeMs: 1000,
  via: "phone", placeId: null, placeName: null, away: false,
  awayReason: null,
  geoRule: null, geoOutcome: null, geoFlagged: false,
  distanceBand: null, accuracyM: null, photoRef: null,
  gaps: [], gapReason: null, ...o });
const consent = (agreed = true): Action => ({ type: "clock-consent",
  employeeId: jose, agreed, on: date, noticeVersion: 1 });
const ev = (k: ClockKind, m: number, o: Partial<ClockDraft> = {}): Action =>
  ({ type: "clock-event", draft: draft(k, m, o) });

describe("consent gating", () => {
  it("records nothing before the notice was answered", () => {
    const s = run(as("employee"), ev("in", 480));
    expect(s.clockEvents).toHaveLength(0);
  });
  it("records once it was, whatever the answer", () => {
    for (const agreed of [true, false]) {
      const s = run(as("employee"), consent(agreed), ev("in", 480));
      expect(s.clockEvents).toHaveLength(1);
    }
  });
  it("takes a photo or place only when agreed, and never on a break",
    () => {
      const yes = run(as("employee"), consent(true));
      const no = run(as("employee"), consent(false));
      expect(captureRules(yes, jose).photo("in")).toBe(true);
      expect(captureRules(yes, jose).place("out")).toBe(true);
      expect(captureRules(yes, jose).photo("break-start")).toBe(false);
      expect(captureRules(no, jose).photo("in")).toBe(false);
      expect(captureRules(no, jose).place("in")).toBe(false);
    });
  it("withdrawing stops photo and place at once", () => {
    const s = run(as("employee"), consent(true), { type:
      "clock-consent-withdraw", employeeId: jose, on: date });
    expect(captureRules(s, jose).photo("in")).toBe(false);
  });
  it("needs a retention period to turn capture on", () => {
    const s = run(as("hr"), { type: "clock-setting", setting: { mode:
      "photo", retentionDays: null, access: "hr" } });
    expect(s.clockSetting.retentionDays).toBe(90);
    const off = run(as("hr"), { type: "clock-setting", setting: { mode:
      "off", retentionDays: null, access: "hr" } });
    expect(off.clockSetting.mode).toBe("off");
  });
});

describe("order, undo and queue", () => {
  it("refuses an event out of order", () => {
    const s = run(as("employee"), consent(), ev("out", 600));
    expect(s.clockEvents).toHaveLength(0);
  });
  it("takes an event back within two minutes only", () => {
    const s = run(as("employee"), consent(), ev("in", 480));
    const id = s.clockEvents[0]!.id;
    const late = run(s, { type: "clock-undo", id, nowMs: 1000 + 120001 });
    expect(late.clockEvents[0]!.undone).toBe(false);
    const ok = run(s, { type: "clock-undo", id, nowMs: 1000 + 119000 });
    expect(ok.clockEvents[0]!.undone).toBe(true);
    expect(dayView(d, ok, jose, date).phase).toBe("not-in");
  });
  it("only the latest event can be taken back", () => {
    const s = run(as("employee"), consent(), ev("in", 480),
      ev("break-start", 720));
    const first = s.clockEvents[1]!.id;
    const r = run(s, { type: "clock-undo", id: first, nowMs: 2000 });
    expect(r.clockEvents[1]!.undone).toBe(false);
  });
  it("holds events offline, hides them from others, then sends them",
    () => {
      const off = run(as("employee"), consent(), { type: "clock-online",
        online: false }, ev("in", 480));
      expect(off.clockEvents[0]!.queued).toBe(true);
      expect(off.clockEvents[0]!.deviceTime).toBe(true);
      expect(dayView(d, off, jose, date, true).events).toHaveLength(0);
      expect(liveRow(d, as("manager", off), jose)?.presence)
        .not.toBe("present");
      const on = run(off, { type: "clock-online", online: true });
      expect(on.clockEvents[0]!.queued).toBe(false);
      expect(on.clockEvents[0]!.deviceTime).toBe(false);
      expect(dayView(d, on, jose, date, true).events).toHaveLength(1);
    });
});

describe("indicator", () => {
  it("is visible in every state where tracking is on", () => {
    let s = run(as("employee"), consent());
    const seenBars: boolean[] = [];
    const step = (a: Action): void => {
      s = reduce(s, a);
      const bar = indicatorBar(sessionOf(d, s, jose));
      seenBars.push(bar.visible);
    };
    step(ev("in", 480));
    expect(seenBars.at(-1)).toBe(true);
    expect(indicatorBar(sessionOf(d, s, jose)).text)
      .toBe("Time tracking is on");
    step({ type: "clock-pause", employeeId: jose });
    expect(indicatorBar(sessionOf(d, s, jose)).text)
      .toBe("Time tracking is paused");
    step({ type: "clock-resume", employeeId: jose });
    step(ev("break-start", 720));
    expect(seenBars.at(-1)).toBe(false);
    step(ev("break-end", 780));
    expect(seenBars.at(-1)).toBe(true);
    step(ev("out", 1020));
    expect(seenBars.at(-1)).toBe(false);
  });
});

describe("late rules and the board", () => {
  const clockedIn = (minute: number): DemoState => run(as("manager"),
    consent(), ev("in", minute));
  it("is on time within the grace and late after it", () => {
    expect(dayView(d, clockedIn(494), jose, date).flags.lateMinutes)
      .toBe(0);
    expect(dayView(d, clockedIn(530), jose, date).flags.lateMinutes)
      .toBe(50);
  });
  it("starts the person not in, then missing past the grace", () => {
    expect(liveRow(d, as("manager"), jose)?.presence).toBe("not-yet");
    const later = as("manager", { clockNow: "08:40" });
    expect(liveRow(d, later, jose)?.presence).toBe("absent");
  });
  it("updates Team today from a clock event, for a manager", () => {
    const s = clockedIn(530);
    const rows = presenceRows(t, new Set([jose]), (id) => liveRow(d, s, id));
    expect(rows[0]).toMatchObject({ presence: "late", clockIn: "08:50",
      lateMinutes: 50 });
  });
  it("raises a late alert that the item page opens", () => {
    const s = clockedIn(530);
    const a = alertsToday(d, s, [jose]);
    expect(a.map((x) => x.kind)).toEqual(["late"]);
    const m = clockAlert({ d, s, time: t }, a[0]!.id);
    expect(m?.how.length).toBeGreaterThan(1);
    expect(m?.ownerId).toBe(d.people.approverOf(jose));
    expect(parseAlert(a[0]!.id)?.employeeId).toBe(jose);
  });
});

describe("privacy", () => {
  const withAway = run(as("hr"), consent(), ev("in", 480, { away: true,
    awayReason: "client", distanceBand: "over-500", accuracyM: 30,
    gaps: ["no-camera"], gapReason: "no-camera" }));
  it("shows IT none of the clock", () => {
    expect(liveRow(d, { ...withAway, role: "it" }, jose)).toBeNull();
    expect(alertsToday(d, { ...withAway, role: "it" }, [jose])).toEqual([]);
  });
  it("shows a manager no away or photo exception, and HR both", () => {
    const m = alertsToday(d, { ...withAway, role: "manager" }, [jose]);
    expect(m.map((x) => x.kind)).not.toContain("away");
    const h = alertsToday(d, { ...withAway, role: "hr" }, [jose]);
    expect(h.map((x) => x.kind)).toEqual(expect.arrayContaining(["away",
      "gap"]));
  });
  it("gives a manager no person on an away item", () => {
    const h = alertsToday(d, { ...withAway, role: "hr" }, [jose])
      .find((x) => x.kind === "away")!;
    const m = clockAlert({ d, s: { ...withAway, role: "manager" },
      time: t }, h.id);
    expect(m?.personId).toBeNull();
  });
  it("opens photos for HR only unless the setting widens it", () => {
    expect(mayOpenPhoto("hr", "hr")).toBe(true);
    expect(mayOpenPhoto("gm", "hr")).toBe(false);
    expect(mayOpenPhoto("gm", "hr-gm")).toBe(true);
    expect(mayOpenPhoto("manager", "hr-manager")).toBe(true);
    expect(mayOpenPhoto("it", "hr-manager")).toBe(false);
  });
  it("keeps no coordinates and no picture in the store or its audit",
    () => {
      const text = JSON.stringify(withAway);
      expect(text).not.toMatch(/data:image|"lat"|"lng"|latitude/);
    });
});

describe("what the device is asked", () => {
  const places = d.clock.places;
  const rules = (photo: boolean, place: boolean) => ({
    photo: (k: ClockKind) => photo && (k === "in" || k === "out"),
    place: (k: ClockKind) => place && (k === "in" || k === "out") });
  const cam = (log: string[]): CameraSession => ({
    stream: {} as MediaStream, stop: () => undefined,
    snap: async (label) => { log.push(label); return "data:image/jpeg;x"; } });
  const here = { lat: places[0]!.lat, lng: places[0]!.lng, accuracyM: 12 };
  const input = (kind: ClockKind, r: ReturnType<typeof rules>,
    camera: CameraSession | null) => ({ kind, rules: r, places,
    time: "08:02", deviceTime: false, camera, cameraGap: null });

  it("reads one location and one photo at check-in, and burns the label",
    async () => {
      const log: string[] = [];
      let reads = 0;
      const out = await captureOnce(input("in", rules(true, true),
        cam(log)), { read: async () => { reads += 1; return here; } },
      memoryFileService());
      expect(reads).toBe(1);
      expect(out.geo.kind).toBe("at");
      expect(log).toEqual(["08:02 | Head office"]);
      expect(out.photoRef).not.toBeNull();
      expect(out.gaps).toEqual([]);
    });
  it("reads nothing on a break", async () => {
    let reads = 0;
    const log: string[] = [];
    const out = await captureOnce(input("break-start", rules(true, true),
      cam(log)), { read: async () => { reads += 1; return here; } },
    memoryFileService());
    expect(reads).toBe(0);
    expect(log).toEqual([]);
    expect(out.photoRef).toBeNull();
  });
  it("marks the time as the device's when offline", async () => {
    const log: string[] = [];
    await captureOnce({ ...input("in", rules(true, false), cam(log)),
      deviceTime: true }, null, memoryFileService());
    expect(log).toEqual(["08:02 (device time) | site not read"]);
  });
  it("never blocks: refusals become gaps", async () => {
    const out = await captureOnce(input("in", rules(true, true), null),
      { read: async () => { throw new DeviceError("refused"); } },
      memoryFileService());
    expect(out.gaps).toEqual(["location-refused", "no-camera"]);
    expect(out.photoRef).toBeNull();
  });
  it("says away from site outside every radius", async () => {
    const out = await captureOnce(input("out", rules(false, true), null),
      { read: async () => ({ lat: 25.2, lng: 55.3, accuracyM: 20 }) },
      memoryFileService());
    expect(out.geo.kind).toBe("away");
  });
});

describe("pay is unchanged by today's clock", () => {
  it("keeps the October headline after a full clocked day", () => {
    const before = d.headline();
    const s = run(as("employee"), consent(), ev("in", 530),
      ev("break-start", 720), ev("break-end", 780), ev("out", 1230,
        { away: true, awayReason: "client" }));
    const view = dayView(d, s, jose, date);
    expect(view.overtime?.run).toBe("2026-11");
    expect(view.flags.lateMinutes).toBe(50);
    // The data is built from the IBANs only: no clock event reaches it.
    const after = buildDemoData().headline();
    expect(after).toEqual(before);
    expect(after.netTotalFils).toBe(93373094n);
    expect(after.grossTotalFils).toBe(93868094n);
    expect(after.heldNetFils).toBe(2530000n);
    expect(after.netTotalFils - after.heldNetFils).toBe(90843094n);
    const oct = d.employees().map((e) => d.people.payslip(e.id)?.netFils);
    const octAfter = buildDemoData().employees().map((e) =>
      buildDemoData().people.payslip(e.id)?.netFils);
    expect(octAfter).toEqual(oct);
  });
});
