import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { auditFor } from "../../src/demo/audit-actions";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { pensionSettingsOf } from "../../src/pension/state";
import { AR, EN } from "../../src/pension/words";
import { FEATURE_OFF, mirrorFeatures, resetFeatures }
  from "../../src/feature-switch/mirror";

/**
 * The pension settings and cohort record (LEDGER 24cx): versions, never
 * edited in place; each step in the audit trail with no person's name,
 * number, cohort or amount.
 */
const d = buildDemoSource().at({});
const ON = d.people.asOf;
const hr: DemoState = { ...INITIAL, role: "hr" };
const run = (s: DemoState, ...a: Action[]): DemoState =>
  a.reduce((x, y) => reduce(x, y), s);
const setting: Action = { type: "pension", op: "setting", by: "emp-002",
  on: ON, computePension: true, difcEmployer: false };
const cohort: Action = { type: "pension", op: "cohort",
  personId: "emp-006", cohort: "dl57-2023", by: "emp-002", on: ON };

describe("pension state", () => {
  beforeEach(() => mirrorFeatures({ ...FEATURE_OFF, dews: true }));
  afterEach(() => resetFeatures());
  it("starts with both settings off", () => {
    expect(pensionSettingsOf(INITIAL)).toEqual({ computePension: false,
      difcEmployer: false });
  });

  it("keeps each save as a new version", () => {
    const s = run(hr, setting, { ...setting, computePension: false,
      difcEmployer: true });
    expect(s.pension.settings.map((v) => v.version)).toEqual([1, 2]);
    expect(pensionSettingsOf(s)).toEqual({ computePension: false,
      difcEmployer: true });
  });

  it("records and clears a cohort", () => {
    const s = run(hr, cohort);
    expect(s.pension.cohort["emp-006"]?.cohort).toBe("dl57-2023");
    const t = run(s, { ...cohort, cohort: null });
    expect(t.pension.cohort["emp-006"]).toBeUndefined();
  });

  it("writes each step to the audit trail without private detail", () => {
    const a = auditFor(setting, hr, d);
    const b = auditFor(cohort, hr, d);
    expect(a?.action).toBe("setup.pension-setting-changed");
    expect(b?.action).toBe("people.pension-cohort-recorded");
    const text = JSON.stringify([a, b]);
    const name = d.employee("emp-006").name.en;
    expect(text).not.toContain(name);
    expect(text).not.toContain("emp-006");
    expect(text).not.toContain("dl57");
    expect(text).not.toMatch(/\bAED\b|\d+\.\d{2}/);
  });
});

describe("pension words", () => {
  it("have the same keys and placeholders in English and Arabic", () => {
    const holes = (x: string): string[] => [...x.matchAll(/\{(\w+)\}/g)]
      .map((m) => m[1] ?? "").sort();
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const [k, v] of Object.entries(EN)) {
      expect([k, holes(AR[k as keyof typeof EN])]).toEqual([k, holes(v)]);
      expect([k, /[؀-ۿ]/.test(AR[k as keyof typeof EN])]).toEqual([k, true]);
    }
  });

  it("make no claim of approval, acceptance or compliance", () => {
    const text = Object.values(EN).join("\n");
    expect(text).not.toMatch(/\bapprov/i);
    expect(text).not.toMatch(/\b(accepts?|accepted|compliant|complies)\b/i);
    expect(text).toMatch(/as we read it/);
  });
});
