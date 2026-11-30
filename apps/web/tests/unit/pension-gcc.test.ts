import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { auditFor } from "../../src/demo/audit-actions";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { homeCountriesOf } from "../../src/pension/state";
import { AR, EN } from "../../src/pension/words";

/**
 * The GCC national's home country (UAE-015): recorded and cleared by
 * HR, a trail line with no name or amount, an older kept story still
 * loads, and the new words match in both languages.
 */
const d = buildDemoSource().at({});
const hr: DemoState = { ...INITIAL, role: "hr" };
const set: Action = { type: "pension", op: "homeCountry",
  personId: "emp-006", country: "OM", by: "emp-002", on: d.people.asOf };

describe("pension home country", () => {
  it("records and clears a home country", () => {
    const s = reduce(hr, set);
    expect(homeCountriesOf(s)["emp-006"]?.country).toBe("OM");
    const t = reduce(s, { ...set, country: null });
    expect(homeCountriesOf(t)["emp-006"]).toBeUndefined();
  });

  it("starts with none, and an older story without the field loads",
    () => {
      expect(homeCountriesOf(INITIAL)).toEqual({});
      const { homeCountry: _h, ...old } = INITIAL.pension;
      const s = { ...INITIAL, pension: old } as DemoState;
      expect(homeCountriesOf(s)).toEqual({});
      expect(homeCountriesOf(reduce(s, set))["emp-006"]?.country)
        .toBe("OM");
    });

  it("writes a trail line with no name, number, country or amount", () => {
    const a = auditFor(set, hr, d);
    expect(a?.action).toBe("people.pension-home-country-recorded");
    const text = JSON.stringify(a);
    expect(text).not.toContain(d.employee("emp-006").name.en);
    expect(text).not.toContain("emp-006");
    expect(text).not.toMatch(/Oman|\bOM\b/);
    expect(text).not.toMatch(/\bAED\b|\d+\.\d{2}/);
  });
});

describe("GCC words", () => {
  const en: Record<string, string> = EN;
  const ar: Record<string, string> = AR;
  const holes = (x: string): string[] => [...x.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();
  const keys = Object.keys(en).filter((k) => /gcc/i.test(k));

  it("exist, and match in English and Arabic with the same holes", () => {
    expect(keys.length).toBeGreaterThan(0);
    for (const k of keys) {
      expect([k, holes(ar[k] ?? "")]).toEqual([k, holes(en[k] ?? "")]);
      expect([k, /[؀-ۿ]/.test(ar[k] ?? "")]).toEqual([k, true]);
    }
  });

  it("claim no approval, acceptance or compliance", () => {
    const text = keys.map((k) => en[k]).join("\n");
    expect(text).not.toMatch(/\bapprov/i);
    expect(text).not.toMatch(/\b(accepts?|accepted|compliant|complies)\b/i);
  });
});
