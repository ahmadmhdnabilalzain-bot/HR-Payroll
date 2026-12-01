import { afterEach, describe, expect, it } from "vitest";
import {
  mirrorPerf,
  PERF_IDS,
  PERF_OFF,
  perfAreaOn,
  perfOn,
  type PerfId,
  resetPerf,
} from "../../src/perf/switches/mirror";
import {
  PERF_SWITCH_INITIAL,
  type PerfSwitchSlice,
  reducePerfSwitch,
} from "../../src/perf/switches/state";
import { FEATURE, W } from "../../src/perf/switches/words";

const base: PerfSwitchSlice = { ...PERF_SWITCH_INITIAL };
const flip = (s: PerfSwitchSlice, feature: PerfId, on: boolean,
  role: "hr" | "gm" | "manager" | "employee" = "hr") =>
  reducePerfSwitch(s, { type: "perf-switch", feature, on,
    by: "emp-001", role, at: "2026-12-01" });

afterEach(() => resetPerf());

describe("performance extras switches", () => {
  it("are all OFF by default, so the sample company sees nothing new",
    () => {
      expect(PERF_SWITCH_INITIAL.perfOn).toEqual(PERF_OFF);
      for (const id of PERF_IDS) expect(PERF_OFF[id]).toBe(false);
    });

  it("only HR and the General manager can switch one on", () => {
    expect(flip(base, "pip", true, "manager")).toBe(base);
    expect(flip(base, "pip", true, "employee")).toBe(base);
    expect(flip(base, "pip", true, "gm").perfOn.pip).toBe(true);
    expect(flip(base, "pip", true, "hr").perfOn.pip).toBe(true);
  });

  it("writes a log line per change, newest first", () => {
    const s = flip(flip(base, "values", true), "values", false);
    expect(s.perfLog.map((e) => e.on)).toEqual([false, true]);
    expect(s.nextPerfEdit).toBe(3);
  });

  it("undo takes back only the latest change to that feature", () => {
    const one = flip(base, "feedback", true);
    const two = flip(one, "feedback", false);
    // The first change is no longer the latest: undo is refused.
    const undo = { type: "perf-switch-undo", id: 1, role: "hr" } as const;
    expect(reducePerfSwitch(two, undo)).toBe(two);
    const back = reducePerfSwitch(two, { ...undo, id: 2 });
    expect(back.perfOn.feedback).toBe(true);
    expect(back.perfLog.find((e) => e.id === 2)?.undone).toBe(true);
  });

  it("a manager cannot take a switch back", () => {
    const one = flip(base, "pip", true);
    const seat = { type: "perf-switch-undo", id: 1, role: "manager" } as const;
    expect(reducePerfSwitch(one, seat)).toBe(one);
  });

  it("a feature area is hidden while its switch is off", () => {
    mirrorPerf(PERF_OFF);
    expect(perfAreaOn("pip.plans")).toBe(false);
    expect(perfAreaOn("competency.gaps")).toBe(false);
    mirrorPerf({ ...PERF_OFF, pip: true });
    expect(perfAreaOn("pip.plans")).toBe(true);
    expect(perfOn("pip")).toBe(true);
    expect(perfAreaOn("feedback.feed")).toBe(false);
  });

  it("the Setup entry is never hidden by a feature switch", () => {
    mirrorPerf(PERF_OFF);
    expect(perfAreaOn("perfsw.setup")).toBe(true);
    expect(perfAreaOn("people.skills")).toBe(true);
  });

  it("every feature has a title, a description and a route, in English " +
    "and Arabic", () => {
    for (const id of PERF_IDS) {
      expect(FEATURE[id].title.en).not.toBe("");
      expect(FEATURE[id].title.ar).not.toBe("");
      expect(FEATURE[id].what.ar).not.toBe("");
      expect(FEATURE[id].href).toMatch(/^#\/perf-/);
    }
    expect(W.notOn.en).toBe("Not on for your company");
  });

  it("no word the product must not use", () => {
    const text = JSON.stringify({ FEATURE, W }).toLowerCase();
    expect(text).not.toContain("approved");
    expect(text).not.toContain("keka");
  });
});
