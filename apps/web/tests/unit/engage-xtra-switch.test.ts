import { afterEach, describe, expect, it } from "vitest";
import {
  resetXtra,
  xtraAreaOn,
  xtraOn,
  XTRA_OFF,
} from "../../src/engage/xtra/mirror";
import {
  reduceXtraSwitch,
  XTRA_SWITCH_INITIAL,
  type XtraSwitchSlice,
} from "../../src/engage/xtra/state";

afterEach(() => resetXtra());

const AT = "2026-11-01";

const flip = (s: XtraSwitchSlice, feature: "polls" | "points",
  on: boolean, role: "hr" | "gm" | "manager" | "employee" = "hr") =>
  reduceXtraSwitch(s, { type: "xtra-switch", feature, on, by: "emp-010",
    role, at: AT });

describe("engagement extras switches", () => {
  it("are both off by default", () => {
    expect(XTRA_SWITCH_INITIAL.xtraOn).toEqual(XTRA_OFF);
    expect(XTRA_SWITCH_INITIAL.xtraOn).toEqual({ polls: false,
      points: false });
    expect(xtraOn("polls")).toBe(false);
    expect(xtraOn("points")).toBe(false);
    expect(xtraAreaOn("polls.list")).toBe(false);
    expect(xtraAreaOn("points.catalogue")).toBe(false);
  });

  it("turn a feature on, and its areas show", () => {
    const s = flip(XTRA_SWITCH_INITIAL, "polls", true);
    expect(s.xtraOn.polls).toBe(true);
    expect(s.xtraOn.points).toBe(false);
    expect(xtraOn("polls")).toBe(true);
    expect(xtraAreaOn("polls.list")).toBe(true);
    expect(xtraAreaOn("points.catalogue")).toBe(false);
  });

  it("never hide an area that is not an extra's", () => {
    expect(xtraAreaOn("people.x")).toBe(true);
    flip(XTRA_SWITCH_INITIAL, "polls", true);
    expect(xtraAreaOn("people.x")).toBe(true);
  });

  it("log who switched it, their role and the date", () => {
    const s = flip(XTRA_SWITCH_INITIAL, "polls", true);
    expect(s.xtraLog).toHaveLength(1);
    expect(s.xtraLog[0]).toEqual({ id: 1, feature: "polls", on: true,
      by: "emp-010", role: "hr", at: AT, undone: false });
  });

  it("let the General manager switch it", () => {
    const s = flip(XTRA_SWITCH_INITIAL, "points", true, "gm");
    expect(s.xtraOn.points).toBe(true);
  });

  it("refuse a plain employee", () => {
    const s = flip(XTRA_SWITCH_INITIAL, "polls", true, "employee");
    expect(s).toBe(XTRA_SWITCH_INITIAL);
    expect(xtraOn("polls")).toBe(false);
  });

  it("refuse a manager", () => {
    const s = flip(XTRA_SWITCH_INITIAL, "polls", true, "manager");
    expect(s).toBe(XTRA_SWITCH_INITIAL);
    expect(xtraAreaOn("polls.list")).toBe(false);
  });

  it("make no change and write no log line when already in that state",
    () => {
      const s = flip(XTRA_SWITCH_INITIAL, "polls", true);
      expect(flip(s, "polls", true)).toBe(s);
      expect(flip(s, "polls", true).xtraLog).toHaveLength(1);
    });

  it("undo restores the previous value and marks the entry", () => {
    const s = flip(XTRA_SWITCH_INITIAL, "polls", true);
    const u = reduceXtraSwitch(s, { type: "xtra-switch-undo", id: 1,
      by: "emp-010", role: "hr", at: AT });
    expect(u.xtraOn.polls).toBe(false);
    expect(u.xtraLog[0]?.undone).toBe(true);
    expect(xtraAreaOn("polls.list")).toBe(false);
    expect(reduceXtraSwitch(u, { type: "xtra-switch-undo", id: 1,
      by: "emp-010", role: "hr", at: AT }))
      .toBe(u);
  });

  it("undo of an off switch turns it back on", () => {
    const on = flip(XTRA_SWITCH_INITIAL, "points", true);
    const off = flip(on, "points", false);
    expect(xtraOn("points")).toBe(false);
    const back = reduceXtraSwitch(off, { type: "xtra-switch-undo",
      id: 2, by: "emp-010", role: "hr", at: AT });
    expect(back.xtraOn.points).toBe(true);
    expect(xtraAreaOn("points.catalogue")).toBe(true);
  });

  it("undo only the newest live edit of a feature", () => {
    const a = flip(XTRA_SWITCH_INITIAL, "polls", true);
    const b = flip(a, "polls", false);
    expect(reduceXtraSwitch(b, { type: "xtra-switch-undo", id: 1,
      by: "emp-010", role: "hr", at: AT }))
      .toBe(b);
  });
});
