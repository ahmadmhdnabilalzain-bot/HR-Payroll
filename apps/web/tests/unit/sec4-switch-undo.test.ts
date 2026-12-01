import { afterEach, describe, expect, it } from "vitest";
import type { Role } from "../../src/demo/state";
import {
  featureOn,
  resetFeatures,
} from "../../src/feature-switch/mirror";
import {
  FEATURE_SWITCH_INITIAL,
  reduceFeatureSwitch,
} from "../../src/feature-switch/state";
import { resetXtra, xtraOn } from "../../src/engage/xtra/mirror";
import {
  reduceXtraSwitch,
  XTRA_SWITCH_INITIAL,
} from "../../src/engage/xtra/state";
import { perfOn, resetPerf } from "../../src/perf/switches/mirror";
import {
  PERF_SWITCH_INITIAL,
  reducePerfSwitch,
} from "../../src/perf/switches/state";
import { resetTalent, talentOn } from "../../src/talentx/switch/mirror";
import {
  reduceTalentSwitch,
  TALENT_SWITCH_INITIAL,
  type TalentSwitchSlice,
} from "../../src/talentx/switch/state";
import { maySwitch, reduceStreaks, STREAK_INITIAL }
  from "../../src/streaks/state";
import {
  READER_INITIAL,
  reduceReader,
} from "../../src/readersync/state";
import {
  reduceWorkflow,
  WORKFLOW_INITIAL,
} from "../../src/workflow/state";
import type { StepDef } from "../../src/workflow/types";

/**
 * SEC-4: the Setup switches refuse any actor who is not HR or the
 * General manager, for setting a switch and for undoing a change. Each
 * case below fails if its role check is removed.
 */

afterEach(() => {
  resetXtra();
  resetTalent();
  resetFeatures();
  resetPerf();
});

const AT = "2026-12-01";
const EMP = "emp-001";
const TALENT_OFF: TalentSwitchSlice = { ...TALENT_SWITCH_INITIAL,
  talentOn: { assess: false, verify: false, succession: false,
    payprop: false, devplan: false, succext: false } };

describe("engagement extras (xtra): undo needs HR or the GM", () => {
  const on = (role: Role) => reduceXtraSwitch(XTRA_SWITCH_INITIAL,
    { type: "xtra-switch", feature: "polls", on: true, by: EMP, role,
      at: AT });

  it("an employee cannot set a switch", () => {
    const s = reduceXtraSwitch(XTRA_SWITCH_INITIAL, { type: "xtra-switch",
      feature: "polls", on: true, by: EMP, role: "employee", at: AT });
    expect(s).toBe(XTRA_SWITCH_INITIAL);
    expect(xtraOn("polls")).toBe(false);
  });

  it("an employee's undo is refused and the switch stays on", () => {
    const s = on("hr");
    const u = reduceXtraSwitch(s, { type: "xtra-switch-undo", id: 1,
      by: EMP, role: "employee", at: AT });
    expect(u).toBe(s);
    expect(u.xtraOn.polls).toBe(true);
    expect(xtraOn("polls")).toBe(true);
  });

  it("a manager's undo is refused and the switch stays on", () => {
    const s = on("gm");
    const u = reduceXtraSwitch(s, { type: "xtra-switch-undo", id: 1,
      by: EMP, role: "manager", at: AT });
    expect(u).toBe(s);
    expect(u.xtraOn.polls).toBe(true);
  });

  it("an employee cannot undo the switching off of a feature", () => {
    const on1 = on("hr");
    const off = reduceXtraSwitch(on1, { type: "xtra-switch",
      feature: "polls", on: false, by: EMP, role: "hr", at: AT });
    const u = reduceXtraSwitch(off, { type: "xtra-switch-undo", id: 2,
      by: EMP, role: "employee", at: AT });
    expect(u).toBe(off);
    expect(u.xtraOn.polls).toBe(false);
  });

  it("HR's undo takes the switch back and marks the entry", () => {
    const s = on("hr");
    const u = reduceXtraSwitch(s, { type: "xtra-switch-undo", id: 1,
      by: EMP, role: "hr", at: AT });
    expect(u.xtraOn.polls).toBe(false);
    expect(u.xtraLog[0]?.undone).toBe(true);
    expect(xtraOn("polls")).toBe(false);
  });

  it("the General manager's undo works too", () => {
    const s = on("gm");
    const u = reduceXtraSwitch(s, { type: "xtra-switch-undo", id: 1,
      by: EMP, role: "gm", at: AT });
    expect(u.xtraOn.polls).toBe(false);
  });
});

describe("talent extras (talentx): undo needs HR or the GM", () => {
  const on = (role: Role) => reduceTalentSwitch(TALENT_OFF,
    { type: "talent-switch", feature: "payprop", on: true, by: EMP, role,
      at: AT });

  it("an employee cannot set a switch", () => {
    const s = reduceTalentSwitch(TALENT_OFF, { type: "talent-switch",
      feature: "payprop", on: true, by: EMP, role: "employee", at: AT });
    expect(s).toBe(TALENT_OFF);
    expect(talentOn("payprop")).toBe(false);
  });

  it("an employee's undo is refused and the switch stays on", () => {
    const s = on("hr");
    const id = s.talentLog[0]?.id ?? 0;
    const u = reduceTalentSwitch(s, { type: "talent-switch-undo", id,
      by: EMP, role: "employee", at: AT });
    expect(u).toBe(s);
    expect(u.talentOn.payprop).toBe(true);
    expect(talentOn("payprop")).toBe(true);
  });

  it("a manager's undo is refused and the switch stays on", () => {
    const s = on("gm");
    const id = s.talentLog[0]?.id ?? 0;
    const u = reduceTalentSwitch(s, { type: "talent-switch-undo", id,
      by: EMP, role: "manager", at: AT });
    expect(u).toBe(s);
    expect(u.talentOn.payprop).toBe(true);
  });

  it("HR's undo takes the switch back and marks the entry", () => {
    const s = on("hr");
    const id = s.talentLog[0]?.id ?? 0;
    const u = reduceTalentSwitch(s, { type: "talent-switch-undo", id,
      by: EMP, role: "hr", at: AT });
    expect(u.talentOn.payprop).toBe(false);
    expect(u.talentLog[0]?.undone).toBe(true);
    expect(talentOn("payprop")).toBe(false);
  });

  it("the General manager's undo works too", () => {
    const s = on("gm");
    const id = s.talentLog[0]?.id ?? 0;
    const u = reduceTalentSwitch(s, { type: "talent-switch-undo", id,
      by: EMP, role: "gm", at: AT });
    expect(u.talentOn.payprop).toBe(false);
  });
});

describe("workflow builder (wf-switch): HR or the GM only", () => {
  const STEP: StepDef = { id: "s1", who: { kind: "role",
    id: "line-manager" }, condition: null, together: false,
    escalate: null, notify: [{ kind: "role", id: "gm" }] };
  const built = reduceWorkflow(WORKFLOW_INITIAL, { type: "wf-save",
    requestType: "expense", steps: [STEP], by: EMP, on: AT });
  const flip = (s: typeof built, on: boolean, role: Role) =>
    reduceWorkflow(s, { type: "wf-switch", requestType: "expense", on,
      by: EMP, day: AT, role });

  it("an employee cannot switch a route on", () => {
    const s = flip(built, true, "employee");
    expect(s).toBe(built);
    expect(s.wfChains["expense"]?.on).toBe(false);
  });

  it("a manager cannot switch a route on", () => {
    expect(flip(built, true, "manager")).toBe(built);
  });

  it("an employee cannot switch a route off", () => {
    const on = flip(built, true, "hr");
    const s = flip(on, false, "employee");
    expect(s).toBe(on);
    expect(s.wfChains["expense"]?.on).toBe(true);
  });

  it("HR can switch a route on and off", () => {
    const on = flip(built, true, "hr");
    expect(on.wfChains["expense"]?.on).toBe(true);
    expect(flip(on, false, "hr").wfChains["expense"]?.on).toBe(false);
  });

  it("the General manager can switch a route on", () => {
    expect(flip(built, true, "gm").wfChains["expense"]?.on).toBe(true);
  });
});

describe("reader sync (rs-switch): HR or IT only, as the Readers page offers",
  () => {
    const set = (on: boolean, role: Role) => reduceReader(READER_INITIAL,
      { type: "rs-switch", on, by: EMP, role });

    it("an employee cannot switch reader sync on", () => {
      const s = set(true, "employee");
      expect(s).toBe(READER_INITIAL);
      expect(s.readerSync.on).toBe(false);
    });

    it("a manager cannot switch reader sync on", () => {
      expect(set(true, "manager")).toBe(READER_INITIAL);
    });

    it("the General manager is refused, as the comment says HR or IT", () => {
      expect(set(true, "gm")).toBe(READER_INITIAL);
    });

    it("HR can switch reader sync on and off", () => {
      const on = set(true, "hr");
      expect(on.readerSync.on).toBe(true);
      expect(reduceReader(on, { type: "rs-switch", on: false, by: EMP,
        role: "hr" }).readerSync.on).toBe(false);
    });

    it("IT can switch reader sync on", () => {
      expect(set(true, "it").readerSync.on).toBe(true);
    });
  });

describe("feature switches (feature-switch): undo needs HR or the GM", () => {
  const on = (role: Role) => reduceFeatureSwitch(FEATURE_SWITCH_INITIAL,
    { type: "feature-switch", feature: "projects", on: true, by: EMP, role,
      at: AT });

  it("an employee cannot set a switch", () => {
    const s = reduceFeatureSwitch(FEATURE_SWITCH_INITIAL,
      { type: "feature-switch", feature: "projects", on: true, by: EMP,
        role: "employee", at: AT });
    expect(s).toBe(FEATURE_SWITCH_INITIAL);
    expect(featureOn("projects")).toBe(false);
  });

  it("an employee's undo is refused and the switch stays on", () => {
    const s = on("hr");
    const u = reduceFeatureSwitch(s, { type: "feature-switch-undo", id: 1,
      by: EMP, role: "employee", at: AT });
    expect(u).toBe(s);
    expect(u.featureOn.projects).toBe(true);
    expect(featureOn("projects")).toBe(true);
  });

  it("HR's undo takes the switch back", () => {
    const s = on("hr");
    const u = reduceFeatureSwitch(s, { type: "feature-switch-undo", id: 1,
      by: EMP, role: "hr", at: AT });
    expect(u.featureOn.projects).toBe(false);
    expect(featureOn("projects")).toBe(false);
  });

  it("the General manager's undo works too", () => {
    const s = on("gm");
    const u = reduceFeatureSwitch(s, { type: "feature-switch-undo", id: 1,
      by: EMP, role: "gm", at: AT });
    expect(u.featureOn.projects).toBe(false);
  });
});

describe("performance switches (perf-switch): undo needs HR or the GM", () => {
  const on = (role: Role) => reducePerfSwitch(PERF_SWITCH_INITIAL,
    { type: "perf-switch", feature: "pip", on: true, by: EMP, role,
      at: AT });

  it("an employee cannot set a switch", () => {
    const s = reducePerfSwitch(PERF_SWITCH_INITIAL, { type: "perf-switch",
      feature: "pip", on: true, by: EMP, role: "employee", at: AT });
    expect(s).toBe(PERF_SWITCH_INITIAL);
    expect(perfOn("pip")).toBe(false);
  });

  it("an employee's undo is refused and the switch stays on", () => {
    const s = on("hr");
    const u = reducePerfSwitch(s, { type: "perf-switch-undo", id: 1,
      role: "employee" });
    expect(u).toBe(s);
    expect(u.perfOn.pip).toBe(true);
    expect(perfOn("pip")).toBe(true);
  });

  it("a manager's undo is refused and the switch stays on", () => {
    const s = on("gm");
    expect(reducePerfSwitch(s, { type: "perf-switch-undo", id: 1,
      role: "manager" })).toBe(s);
  });

  it("HR's undo takes the switch back and marks the entry", () => {
    const s = on("hr");
    const u = reducePerfSwitch(s, { type: "perf-switch-undo", id: 1,
      role: "hr" });
    expect(u.perfOn.pip).toBe(false);
    expect(u.perfLog[0]?.undone).toBe(true);
    expect(perfOn("pip")).toBe(false);
  });

  it("the General manager's undo works too", () => {
    const s = on("gm");
    expect(reducePerfSwitch(s, { type: "perf-switch-undo", id: 1,
      role: "gm" }).perfOn.pip).toBe(false);
  });
});

describe("streaks: the switches follow the same HR and GM rule", () => {
  it("only HR and the General manager may change them", () => {
    expect(maySwitch({ role: "hr", readOnly: false })).toBe(true);
    expect(maySwitch({ role: "gm", readOnly: false })).toBe(true);
    expect(maySwitch({ role: "employee", readOnly: false })).toBe(false);
    expect(maySwitch({ role: "hr", readOnly: true })).toBe(false);
  });

  it("an employee's change is refused and the state is unchanged", () => {
    const s = { ...STREAK_INITIAL, role: "employee" as Role,
      readOnly: false };
    expect(reduceStreaks(s, { type: "streak-view", on: true, by: EMP }))
      .toBe(s);
  });
});
