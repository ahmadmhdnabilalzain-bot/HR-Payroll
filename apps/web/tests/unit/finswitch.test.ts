import { afterEach, describe, expect, it } from "vitest";
import { ALL_AREAS } from "../../src/nav/areas";
import {
  FIN_FEATURES,
  FIN_OFF,
  finAreaOn,
  finOn,
  resetFin,
} from "../../src/finswitch/mirror";
import {
  reduceFinSwitch,
  FIN_SWITCH_INITIAL,
  type FinSwitchSlice,
} from "../../src/finswitch/state";
import { FEATURE, W } from "../../src/finswitch/words";

const start: FinSwitchSlice = { ...FIN_SWITCH_INITIAL,
  finOn: { ...FIN_OFF } };
const flip = (s: FinSwitchSlice, feature: (typeof FIN_FEATURES)[number],
  on: boolean, role: "hr" | "gm" | "manager" | "employee" | "it" = "hr") =>
  reduceFinSwitch(s, { type: "fin-switch", feature, on, by: "emp-001",
    role, at: "2026-12-01" });

afterEach(() => resetFin());

describe("finance feature switches", () => {
  it("are all off by default", () => {
    expect(FIN_SWITCH_INITIAL.finOn).toEqual({ connectors: false,
      filedrop: false, einvx: false });
    expect(FIN_SWITCH_INITIAL.finLog).toEqual([]);
    for (const id of FIN_FEATURES) expect(finOn(id)).toBe(false);
    expect(finAreaOn("setup.connectors")).toBe(false);
    expect(finAreaOn("filedrop.x")).toBe(false);
    expect(finAreaOn("einvx.x")).toBe(false);
  });

  it("keep areas that are not a feature's on", () => {
    expect(finAreaOn("people.everyone")).toBe(true);
    expect(finAreaOn("talentsw.setup")).toBe(true);
    expect(finAreaOn("finswitch.connectors")).toBe(true);
    expect(finAreaOn("setup.company")).toBe(true);
  });

  it("turn a feature on when HR flips it", () => {
    const s = flip(start, "connectors", true, "hr");
    expect(s.finOn.connectors).toBe(true);
    expect(finOn("connectors")).toBe(true);
    expect(finAreaOn("setup.connectors")).toBe(true);
    expect(finAreaOn("filedrop.x")).toBe(false);
  });

  it("turn a feature on when the General manager flips it", () => {
    const s = flip(start, "einvx", true, "gm");
    expect(s.finOn.einvx).toBe(true);
    expect(finAreaOn("einvx.invoices")).toBe(true);
  });

  it("refuse a manager, an employee and IT (state unchanged)", () => {
    for (const role of ["manager", "employee", "it"] as const) {
      expect(flip(start, "filedrop", true, role)).toBe(start);
    }
    expect(finAreaOn("filedrop.x")).toBe(false);
  });

  it("undo reverts the switch and marks the entry", () => {
    const on = flip(start, "filedrop", true);
    const id = on.finLog[0]?.id ?? 0;
    const u = reduceFinSwitch(on, { type: "fin-switch-undo", id });
    expect(u.finOn.filedrop).toBe(false);
    expect(u.finLog[0]?.undone).toBe(true);
    expect(finAreaOn("filedrop.x")).toBe(false);
    expect(reduceFinSwitch(u, { type: "fin-switch-undo", id })).toBe(u);
  });

  it("undo only the newest live edit of a feature", () => {
    const a = flip(start, "connectors", true);
    const b = flip(a, "connectors", false);
    const first = a.finLog[0]?.id ?? 0;
    expect(reduceFinSwitch(b, { type: "fin-switch-undo", id: first }))
      .toBe(b);
  });

  it("logs who, their role and the demo's date", () => {
    const s = flip(start, "connectors", true, "gm");
    expect(s.finLog).toHaveLength(1);
    expect(s.finLog[0]).toMatchObject({ by: "emp-001", role: "gm",
      at: "2026-12-01", on: true, feature: "connectors", undone: false });
    expect(s.nextFinEdit).toBe(2);
  });

  it("refuse a no-op so no audit line is written", () => {
    const s = flip(start, "einvx", false);
    expect(s).toBe(start);
  });

  it("has Arabic for every word and feature, and no approval word", () => {
    const pairs = [...Object.values(W), ...FIN_FEATURES.flatMap((id) =>
      [FEATURE[id].title, FEATURE[id].what])];
    for (const p of pairs) {
      expect(p.ar).toMatch(/[؀-ۿ]/);
      expect(p.en).not.toMatch(/approv/i);
    }
  });

  it("lists the three Setup rows for HR and the GM only, not IT", () => {
    const rows = ALL_AREAS.filter((a) => a.id.startsWith("finswitch."));
    expect(rows.map((a) => a.id).sort()).toEqual([
      "finswitch.connectors", "finswitch.einvx", "finswitch.filedrop",
    ]);
    for (const a of rows) {
      expect(a.section).toBe("setup");
      expect(a.roles).toEqual(["hr", "gm"]);
      expect(a.noIt).toBe(true);
    }
  });
});
