import { describe, expect, it } from "vitest";
import { AR as FLOW_AR, EN as FLOW_EN } from "../../src/payrun/flow/words";
import { AR as OTHER_AR, EN as OTHER_EN } from "../../src/otherpay/words";
import { AR as HIREPOL_AR, EN as HIREPOL_EN }
  from "../../src/hirepol/words";
import { AR as ADV_AR, EN as ADV_EN } from "../../src/leaveadv/words";
import { AR as CO_AR, EN as CO_EN } from "../../src/compoff/words";
import { AR as BM_AR, EN as BM_EN } from "../../src/benchmarks/words";
import { readWeb } from "../helpers/files";

/**
 * The words of the pay run's chain and of Other payments: English and
 * Arabic have the same keys and the same placeholders, no screen says
 * "bank" (the tenant words ratchet), "approved", or a claim that a file
 * is accepted or lawful, and the Arabic carries the native-review
 * mark of the advisor method.
 */
const SETS: [string, Record<string, string>, Record<string, string>,
  string][] = [
  ["payrun flow", FLOW_EN, FLOW_AR, "src/payrun/flow/words.ts"],
  ["otherpay", OTHER_EN, OTHER_AR, "src/otherpay/words.ts"],
  ["hirepol", HIREPOL_EN, HIREPOL_AR, "src/hirepol/words.ts"],
  ["leaveadv", ADV_EN, ADV_AR, "src/leaveadv/words.ts"],
  ["compoff", CO_EN, CO_AR, "src/compoff/words.ts"],
  ["benchmarks", BM_EN, BM_AR, "src/benchmarks/words.ts"],
];
const holes = (s: string): string[] => [...s.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").sort();

describe.each(SETS)("%s words", (_name, en, ar, file) => {
  it("has the same keys in English and Arabic", () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort());
  });

  it("has the same placeholders in each pair", () => {
    for (const k of Object.keys(en)) {
      expect([k, holes(ar[k] ?? "")]).toEqual([k, holes(en[k] ?? "")]);
    }
  });

  it("has no empty text, and Arabic is Arabic", () => {
    for (const [k, v] of Object.entries(ar)) {
      expect([k, v.trim().length > 0]).toEqual([k, true]);
      expect([k, /[؀-ۿ]/.test(v)]).toEqual([k, true]);
    }
  });

  it("says nothing the screens must not", () => {
    const text = Object.values(en).join("\n");
    expect(text).not.toMatch(/\bbank/i);
    expect(text).not.toMatch(/\bapprov/i);
    expect(text).not.toMatch(/keka|compliant|lawful|accepted by|legal/i);
  });

  it("marks the Arabic as awaiting native review, never reviewed", () => {
    const src = readWeb(file);
    expect(src).toContain("NEEDS NATIVE REVIEW");
    expect(src).not.toMatch(/native speaker (has )?reviewed/i);
  });
});

describe("Other payments say 'Not a payroll'", () => {
  it("in both languages, and on every type's screens", () => {
    expect(OTHER_EN["not.payroll"]).toBe("Not a payroll");
    expect(OTHER_AR["not.payroll"]).not.toBe("");
    expect(OTHER_EN["list.honest"]).toContain("never changes the month's");
    expect(OTHER_EN["page.not"]).toContain("Not a payroll");
  });
});
