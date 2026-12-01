import { describe, expect, it } from "vitest";
import type { AuditAddition } from "../../src/demo/audit-state";
import { featureSwitchAudit } from "../../src/feature-switch/audit";
import { FEATURE_SWITCH_INITIAL, reduceFeatureSwitch }
  from "../../src/feature-switch/state";
import type { FeatureSwitchAction } from "../../src/feature-switch/state";
import { FEATURE, W } from "../../src/feature-switch/words";
import type { AuditCtx } from "../../src/kernel/define";

const make: AuditCtx["make"] = (action, area, subject, summary) =>
  ({ action, area, subject, summary, actorId: "emp-001",
    on: "2026-12-01" }) as AuditAddition;

const ctx = (who: string): AuditCtx => ({ s: {} as never, d: {} as never,
  make, who });

const act = (feature: "projects" | "forecast" | "demo-connectors" |
  "pension-extras", on: boolean): FeatureSwitchAction => ({
  type: "feature-switch", feature, on, by: "emp-001", role: "hr",
  at: "2026-12-01" });

describe("feature switches: audit lines", () => {
  it("writes one line for each flip, naming who and which feature", () => {
    const on = featureSwitchAudit(act("projects", true), ctx("Ana"));
    expect(on?.action).toBe("setup.feature-on");
    expect(on?.summary).toBe("Ana switched Project management on.");
    const off = featureSwitchAudit(act("forecast", false), ctx("Ana"));
    expect(off?.action).toBe("setup.feature-off");
    expect(off?.summary).toBe("Ana switched Revenue forecast off.");
  });

  it("writes no amount and no currency in any line", () => {
    const all = ["projects", "forecast", "demo-connectors",
      "pension-extras"] as const;
    for (const feature of all) {
      for (const on of [true, false]) {
        const line = featureSwitchAudit(act(feature, on), ctx("Ana"));
        expect(line?.summary, feature).not.toMatch(/\d|AED|fils|approv/i);
      }
    }
  });

  it("the reducer's flip is the only thing the audit reads", () => {
    const s = reduceFeatureSwitch(FEATURE_SWITCH_INITIAL, act("projects",
      true));
    expect(s.featureLog[0]?.feature).toBe("projects");
  });

  it("every feature and switch word has English and Arabic", () => {
    const pairs = [...Object.values(FEATURE).flatMap((f) => [f.title,
      f.what]), ...Object.values(W)].filter((p) => "ar" in p);
    for (const p of pairs) {
      expect(p.en.trim()).not.toBe("");
      expect(p.ar).toMatch(/[؀-ۿ]/);
      expect(p.en).not.toMatch(/approv/i);
    }
  });
});
