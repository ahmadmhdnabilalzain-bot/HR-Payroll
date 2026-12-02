import { verifyHistory, type VersionHistory } from "@payroll/tenant";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, type Action } from "../../src/demo/state";
import { seedHistory } from "../../src/config-versions/seed";
import { recordSetting, SETUP_SAVE_TYPES, type SetupSaveType }
  from "../../src/setup/record/record";
import { reduceRules } from "../../src/setup/rules/state";

const src = buildDemoSource();
const d = src.at({});
const on = d.payCalendar().asOf;
const seed = (): VersionHistory => seedHistory("Rana Haddad", "Omar Test");

/** One sample action per Setup save type: the audit test walks these. */
const SAMPLE: Record<SetupSaveType, () => Action> = {
  "rule-edit": () => ({ type: "rule-edit", edit: { key: "policy:annualDays",
    value: 31, what: "Annual leave set to 31 days", who: "Fatima Al Ketbi",
    role: "HR", on } }),
  "rule-undo": () => ({ type: "rule-undo", id: 1 }),
};

describe("a Setup save writes a configuration version", () => {
  it("adds version 6 after the seeded five, and the chain holds", () => {
    const h = recordSetting(seed(), { key: "policy:annualDays",
      what: "Annual leave set to 31 days", value: 31,
      who: "Fatima Al Ketbi", on });
    expect(h.ok).toBe(true);
    if (!h.ok) return;
    expect(h.value).toHaveLength(6);
    const v6 = h.value[5]!;
    expect(v6.number).toBe(6);
    expect(v6.reason).toBe("Annual leave set to 31 days");
    expect(v6.when).toBe(on);
    expect((v6.config as { setup: { "policy:annualDays": number } })
      .setup["policy:annualDays"]).toBe(31);
    expect(verifyHistory(h.value)).toEqual([]);
  });

  it("records a secret as changed only, never its value", () => {
    const h = recordSetting(seed(), { key: "connect:apiKey",
      what: "API key changed", value: null, who: "x", on });
    expect(h.ok).toBe(true);
    if (!h.ok) return;
    const cfg = h.value[5]!.config as { setup: Record<string, unknown> };
    expect(cfg.setup["connect:apiKey"]).toBe("changed");
  });

  it("refuses a save that changes nothing", () => {
    const first = recordSetting(seed(), { key: "policy:annualDays",
      what: "a", value: 31, who: "x", on });
    if (!first.ok) throw new Error("setup failed");
    const again = recordSetting(first.value, { key: "policy:annualDays",
      what: "a", value: 31, who: "x", on });
    expect(again.ok).toBe(false);
  });

  it("the reducer appends the version it is given", () => {
    const v = recordSetting(seed(), { key: "k", what: "w", value: 1,
      who: "x", on });
    if (!v.ok) throw new Error("setup failed");
    const s = reduceRules({ ...INITIAL }, { type: "setup-version",
      version: v.value[5]! });
    expect(s.setupVersions).toHaveLength(1);
    expect(s.setupVersions[0]!.number).toBe(6);
  });
});

describe("every Setup save action writes an audit line", () => {
  it("has a sample for each listed type", () => {
    expect(Object.keys(SAMPLE).sort()).toEqual([...SETUP_SAVE_TYPES].sort());
  });

  for (const type of SETUP_SAVE_TYPES) {
    it(`${type} adds an audit entry`, () => {
      const a = SAMPLE[type]();
      const entry = auditFor(a, INITIAL, d);
      expect(entry).not.toBeNull();
      expect(entry?.area).toBe("setup");
    });
  }
});
