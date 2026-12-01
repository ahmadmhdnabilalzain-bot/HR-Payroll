import { beforeEach, describe, expect, it } from "vitest";
import {
  HIREPLUS_IDS,
  HIREPLUS_OFF,
  hireplusAreaOn,
  hireplusOn,
  mirrorHireplus,
  resetHireplus,
} from "../../src/hireplus/mirror";
import {
  HIREPLUS_INITIAL,
  reduceHirePlus,
  type HirePlusSlice,
} from "../../src/hireplus/state";

const flip = (s: HirePlusSlice, feature: (typeof HIREPLUS_IDS)[number],
  on: boolean, role: "hr" | "gm" | "manager" | "employee" | "it" = "hr")
  : HirePlusSlice => reduceHirePlus(s, { type: "hireplus-switch", feature,
    on, by: "P-1", role, at: "2026-12-01" });

describe("hiring extras switches", () => {
  beforeEach(() => resetHireplus());

  it("are all OFF by default, in the state and the mirror", () => {
    expect(HIREPLUS_INITIAL.hireOn).toEqual(HIREPLUS_OFF);
    for (const id of HIREPLUS_IDS) expect(hireplusOn(id)).toBe(false);
  });

  it("are ON only after HR or GM turns one on", () => {
    const s = flip(HIREPLUS_INITIAL, "stages", true);
    expect(s.hireOn.stages).toBe(true);
    expect(hireplusOn("stages")).toBe(true);
    expect(hireplusOn("internal")).toBe(false);
  });

  it("refuse a change by any other role (same state, no log line)", () => {
    for (const role of ["manager", "employee", "it"] as const) {
      expect(flip(HIREPLUS_INITIAL, "tags", true, role))
        .toBe(HIREPLUS_INITIAL);
    }
    expect(flip(HIREPLUS_INITIAL, "tags", true, "gm").hireOn.tags)
      .toBe(true);
  });

  it("undo takes back only the latest change to that feature", () => {
    const on = flip(HIREPLUS_INITIAL, "boards", true);
    const off = flip(on, "boards", false);
    const back = reduceHirePlus(off, { type: "hireplus-switch-undo",
      id: off.hireLog[0]!.id });
    expect(back.hireOn.boards).toBe(true);
    expect(hireplusOn("boards")).toBe(true);
    const undoneTwice = reduceHirePlus(back, { type:
      "hireplus-switch-undo", id: off.hireLog[0]!.id });
    expect(undoneTwice).toBe(back);
  });

  it("gates feature areas and never gates the Setup page", () => {
    expect(hireplusAreaOn("hireplus.setup")).toBe(true);
    expect(hireplusAreaOn("hireplus.video.connector")).toBe(false);
    mirrorHireplus({ ...HIREPLUS_OFF, video: true });
    expect(hireplusAreaOn("hireplus.video.connector")).toBe(true);
    expect(hireplusAreaOn("recruiting.board")).toBe(true);
  });
});
