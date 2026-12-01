import { afterEach, describe, expect, it } from "vitest";
import {
  mirrorTalent,
  resetTalent,
  talentAreaOn,
  talentOn,
  TALENT_IDS,
  TALENT_OFF,
} from "../../src/talentx/switch/mirror";
import {
  reduceTalentSwitch,
  TALENT_SWITCH_INITIAL,
  type TalentSwitchSlice,
} from "../../src/talentx/switch/state";
import { FEATURE, W } from "../../src/talentx/switch/words";

const off0: TalentSwitchSlice = { ...TALENT_SWITCH_INITIAL,
  talentOn: { assess: false, verify: false, succession: false,
    payprop: false, devplan: false, succext: false } };
const on = (s: TalentSwitchSlice, feature: (typeof TALENT_IDS)[number],
  role: "hr" | "gm" | "manager" = "hr") =>
  reduceTalentSwitch(s, { type: "talent-switch", feature, on: true,
    by: "emp-001", role, at: "2026-10-31" });

afterEach(() => resetTalent());

describe("talent extras switches", () => {
  it("start on for assess, verify, succession and payprop (owner " +
    "ruling 24dm), and off for development plans (brief 1 Dec 2026) " +
    "and the succession and pool extras", () => {
    expect(TALENT_SWITCH_INITIAL.talentOn).toEqual(TALENT_OFF);
    for (const id of ["assess", "verify", "succession", "payprop"] as const) {
      expect(talentAreaOn(`${id}.anything`)).toBe(true);
      expect(talentOn(id)).toBe(true);
    }
    for (const id of ["devplan", "succext"] as const) {
      expect(talentOn(id)).toBe(false);
    }
    expect(talentAreaOn("devplan.anything")).toBe(false);
  });

  it("the succession extras switch lists its own row and is off", () => {
    expect(TALENT_IDS).toContain("succext");
    expect(FEATURE.succext.href).toBe("#/talent-succession/map");
    // No area of its own: nothing is added to the navigation while off.
    expect(talentAreaOn("succext.anything")).toBe(false);
    const s = on(off0, "succext");
    expect(s.talentOn.succext).toBe(true);
    expect(s.talentOn.succession).toBe(false);
  });

  it("hide the areas of a feature switched off", () => {
    mirrorTalent({ ...TALENT_OFF, assess: false });
    expect(talentAreaOn("assess.interviews")).toBe(false);
    expect(talentAreaOn("verify.cases")).toBe(true);
  });

  it("never hide an area that is not a talent feature's", () => {
    expect(talentAreaOn("people.everyone")).toBe(true);
    expect(talentAreaOn("talentsw.setup")).toBe(true);
    expect(talentAreaOn("recruiting.board")).toBe(true);
  });

  it("turn one feature on and leave the others off", () => {
    const s = on(off0, "succession");
    expect(s.talentOn.succession).toBe(true);
    expect(talentAreaOn("succession.map")).toBe(true);
    expect(talentAreaOn("assess.interviews")).toBe(false);
    expect(s.talentLog).toHaveLength(1);
    expect(s.talentLog[0]?.by).toBe("emp-001");
  });

  it("refuse anyone but HR and the General manager", () => {
    const s = on(off0, "assess", "manager");
    expect(s).toBe(off0);
    expect(on(off0, "assess", "gm").talentOn.assess)
      .toBe(true);
  });

  it("refuse a no-op so no audit line is written", () => {
    const s = on(off0, "verify");
    expect(on(s, "verify")).toBe(s);
  });

  it("undo restores the switch and marks the entry", () => {
    const s = on(off0, "payprop");
    const id = s.talentLog[0]?.id ?? 0;
    const u = reduceTalentSwitch(s, { type: "talent-switch-undo", id,
      by: "emp-001", role: "hr", at: "2026-10-31" });
    expect(u.talentOn.payprop).toBe(false);
    expect(u.talentLog[0]?.undone).toBe(true);
    expect(talentAreaOn("payprop.proposals")).toBe(false);
    expect(reduceTalentSwitch(u, { type: "talent-switch-undo", id,
      by: "emp-001", role: "hr", at: "2026-10-31" }))
      .toBe(u);
  });

  it("mirror follows a hydrated state", () => {
    mirrorTalent({ ...TALENT_OFF, verify: false });
    expect(talentAreaOn("verify.cases")).toBe(false);
  });

  it("has Arabic for every word and feature", () => {
    const pairs = [...Object.values(W), ...TALENT_IDS.flatMap((id) =>
      [FEATURE[id].title, FEATURE[id].what])];
    for (const p of pairs) {
      expect(p.ar).toMatch(/[؀-ۿ]/);
      expect(p.en).not.toMatch(/approved/i);
    }
  });

  it("undo only the newest live edit of a feature", () => {
    const a = on(off0, "assess");
    const b = reduceTalentSwitch(a, { type: "talent-switch",
      feature: "assess", on: false, by: "emp-001", role: "hr",
      at: "2026-10-31" });
    const first = a.talentLog[0]?.id ?? 0;
    expect(reduceTalentSwitch(b, { type: "talent-switch-undo",
      id: first, by: "emp-001", role: "hr", at: "2026-10-31" }))
      .toBe(b);
  });
});
