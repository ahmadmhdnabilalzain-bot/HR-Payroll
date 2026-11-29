import { describe, expect, it } from "vitest";
import { isValidIsoDate } from "../src/dates";
import {
  EMIRATI_RULE_PACKS,
  EMIRATI_RULES,
  emiratiRule,
  ruleHoldsOn,
} from "../src/rules/emiratisation-rules";
import { selectPack } from "../src/rules/select";
import { sourceOf } from "../src/sources";

const PACK = EMIRATI_RULE_PACKS[0]!;

describe("ae-emiratisation rules: shape", () => {
  it("has the pack id and is open-ended", () => {
    expect(PACK.id).toBe("ae-emiratisation");
    expect(PACK.effectiveTo).toBeNull();
    expect(selectPack(EMIRATI_RULE_PACKS, "2031-05-05").id)
      .toBe("ae-emiratisation");
  });

  it("every rule has dates, a status, a tier and the lawyer flag", () => {
    for (const r of EMIRATI_RULES) {
      expect(r.lawyerVerify, r.key).toBe(true);
      expect(["official", "single-source", "convention", "unsourced"],
        r.key).toContain(r.status);
      for (const d of [r.effectiveFrom, r.effectiveTo]) {
        if (d !== null) expect(isValidIsoDate(d), r.key).toBe(true);
      }
      if (r.effectiveFrom !== null && r.effectiveTo !== null) {
        expect(r.effectiveFrom <= r.effectiveTo, r.key).toBe(true);
      }
      expect(Object.hasOwn(PACK.params, r.key), r.key).toBe(true);
    }
    expect(Object.keys(PACK.params).length).toBe(EMIRATI_RULES.length);
  });

  it("every source id resolves, and official rules name a source", () => {
    for (const r of EMIRATI_RULES) {
      for (const id of r.sourceIds) expect(() => sourceOf(id)).not.toThrow();
      if (r.status === "official" || r.status === "single-source") {
        expect(r.sourceIds.length, r.key).toBeGreaterThan(0);
        expect(r.tier, r.key).not.toBeNull();
        expect(PACK.params[r.key]!.source, r.key).not.toBeNull();
      }
    }
  });

  it("an unsourced rule holds no value and no source", () => {
    const none = EMIRATI_RULES.filter((r) => r.status === "unsourced");
    expect(none.length).toBeGreaterThan(8);
    for (const r of none) {
      expect(r.value, r.key).toBeNull();
      expect(PACK.params[r.key]!.value, r.key).toBeNull();
      expect(PACK.params[r.key]!.source, r.key).toBeNull();
      expect(r.note.length, r.key).toBeGreaterThan(10);
    }
  });

  it("the single-source marks are the ones the research lists", () => {
    const single = EMIRATI_RULES.filter((r) => r.status === "single-source")
      .map((r) => r.key);
    for (const k of ["emirati.band50.targetBps", "emirati.minWageFils",
      "emirati.contribution.monthlyPerPostFils",
      "emirati.countedNationalities"]) expect(single).toContain(k);
    expect(emiratiRule("emirati.band50.stepBps").status).toBe("official");
  });

  it("holds the research values with their end dates", () => {
    const t = emiratiRule("emirati.band50.targetBps");
    expect([t.value, t.effectiveTo]).toEqual([1000, "2026-12-31"]);
    expect(emiratiRule("emirati.band50.stepBps").value).toBe(200);
    expect(emiratiRule("emirati.contribution.monthlyPerPostFils").value)
      .toBe(1000000);
    expect(emiratiRule("emirati.contribution.band20.2025Fils").value)
      .toBe(9600000);
    expect(emiratiRule("emirati.contribution.band20.2026Fils").value)
      .toBe(10800000);
    const fines = [1, 2, 3].map((n) =>
      emiratiRule(`emirati.circumvention.fine_${String(n)}`).value);
    expect(fines).toEqual([10000000, 30000000, 50000000]);
    const w = emiratiRule("emirati.minWageFils");
    expect([w.value, w.effectiveFrom]).toEqual([600000, "2026-07-01"]);
    expect(emiratiRule("emirati.minWageBasis").status).toBe("unsourced");
  });

  it("flags the contribution as having no date and no formula", () => {
    const r = emiratiRule("emirati.contribution.monthlyPerPostFils");
    expect(r.effectiveFrom).toBeNull();
    expect(r.note).toMatch(/No effective date and no formula/);
    expect(emiratiRule("emirati.contribution.formula").status)
      .toBe("unsourced");
  });

  it("flags the rounding as our convention with its gap named", () => {
    const r = emiratiRule("emirati.band50.requiredRounding");
    expect(r.status).toBe("convention");
    expect(r.note).toMatch(/MoHRE uses was not found/);
  });

  it("holds the bank regime as unconfirmed, with no target applied", () => {
    const r = emiratiRule("emirati.cbuae.regime");
    expect(r.status).toBe("unsourced");
    expect(r.value).toBeNull();
    expect(r.note).toMatch(/Unconfirmed for this sector/);
    expect(emiratiRule("emirati.cbuae.bindingInstrument").status)
      .toBe("unsourced");
    expect(emiratiRule("emirati.cbuae.sectorTarget.banking").status)
      .toBe("single-source");
  });

  it("knows no 2027 figure for the 50-plus target", () => {
    const t = emiratiRule("emirati.band50.targetBps");
    expect(ruleHoldsOn(t, "2026-12-31")).toBe(true);
    expect(ruleHoldsOn(t, "2027-01-01")).toBe(false);
    expect(EMIRATI_RULES.filter((r) => r.key.includes("2027") &&
      r.status === "official")).toEqual([]);
  });

  it("an unknown key throws a coded error", () => {
    expect(() => emiratiRule("emirati.nope")).toThrow(/unknown/);
  });

  it("says no amount for Nafis is set", () => {
    const r = emiratiRule("emirati.nafis.amounts");
    expect(r.status).toBe("unsourced");
    expect(r.note).toMatch(/take them from the client's own Nafis/);
    expect(emiratiRule("emirati.nafis.noPayReduction").value).toBe(true);
  });
});
