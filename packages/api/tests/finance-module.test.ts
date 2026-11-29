import {
  FINANCE_DEFAULTS,
  FINANCE_GRANTS,
  FINANCE_MODULE,
  FINANCE_MODULE_ID,
  FINANCE_PERMISSIONS,
  FinanceEntitySettings,
  FinanceSettings,
  defaultEntityMode,
} from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { financeModule } from "../src/ledger/module";

/** The keys of Appendix F, by where they live in the fragment. */
const TOP_KEYS = ["accrualMethod", "approvalChains", "businessLines",
  "capitalisationThreshold", "chartTemplate", "declaredHostingRegion",
  "documentReader", "entities", "postingRuleSet", "retentionClasses",
  "rollUpGroupSize", "usefulLives"];
const ENTITY_KEYS = ["apportionmentMethod", "code", "extMap",
  "fiscalYearStart", "glExportTarget", "lockPolicy", "mode", "name",
  "nameAr", "vatTaxYearEnd"];

describe("the finance settings fragment (Appendix F)", () => {
  it("holds exactly the Appendix F keys", () => {
    expect(Object.keys(FinanceSettings.shape).sort()).toEqual(TOP_KEYS);
    expect(Object.keys(FinanceEntitySettings.shape).sort())
      .toEqual(ENTITY_KEYS);
  });

  it("every sector default validates and round trips as JSON", () => {
    for (const [sector, d] of Object.entries(FINANCE_DEFAULTS)) {
      const parsed = FinanceSettings.parse(d);
      expect(JSON.parse(JSON.stringify(parsed)), sector).toEqual(parsed);
    }
  });

  it("sector defaults pick the chart template and the entity mode", () => {
    expect(FINANCE_DEFAULTS.bank.chartTemplate).toBe("bank");
    expect(FINANCE_DEFAULTS.insurer.chartTemplate).toBe("insurer");
    expect(FINANCE_DEFAULTS.sme.chartTemplate).toBe("sme");
    expect(FINANCE_DEFAULTS.base.chartTemplate).toBeNull();
    expect(defaultEntityMode("bank")).toBe("sub-ledger");
    expect(defaultEntityMode("insurer")).toBe("sub-ledger");
    expect(defaultEntityMode("sme")).toBe("books");
  });

  it("has no silent default for what a person must decide", () => {
    const d = FINANCE_DEFAULTS.bank;
    expect(d.accrualMethod).toBeNull();
    expect(d.capitalisationThreshold).toBeNull();
    expect(d.postingRuleSet).toBeNull();
    expect(d.rollUpGroupSize).toBe(3);
    expect(d.documentReader).toBe("off");
    expect(d.entities).toEqual([]);
  });

  it("refuses an unknown key, a bad month and a secret-shaped field", () => {
    const ok = FINANCE_DEFAULTS.bank;
    expect(FinanceSettings.safeParse({ ...ok, surprise: 1 }).success)
      .toBe(false);
    const e = { code: "MAIN", name: "Main", nameAr: null, mode: "books",
      fiscalYearStart: 1, vatTaxYearEnd: null, lockPolicy: "strict",
      glExportTarget: null, apportionmentMethod: null, extMap: {} };
    expect(FinanceEntitySettings.safeParse(e).success).toBe(true);
    expect(FinanceEntitySettings.safeParse({ ...e, fiscalYearStart: 13 })
      .success).toBe(false);
    expect(FinanceEntitySettings.safeParse({ ...e, apiKey: "x" }).success)
      .toBe(false);
    expect(FinanceEntitySettings.safeParse({ ...e, lockPolicy: "loose" })
      .success).toBe(false);
  });

  it("declares the nine grants as permissions", () => {
    expect(FINANCE_GRANTS).toHaveLength(9);
    expect(FINANCE_PERMISSIONS).toEqual(FINANCE_GRANTS.map(
      (g) => `finance.${g}`));
    expect(new Set(FINANCE_PERMISSIONS).size).toBe(9);
  });

  it("the backend module extends the fragment with its hook only", () => {
    expect(financeModule.id).toBe(FINANCE_MODULE_ID);
    expect(financeModule.id).toBe("finance");
    expect(financeModule.settings).toBe(FINANCE_MODULE.settings);
    expect(financeModule.defaults).toBe(FINANCE_DEFAULTS);
    expect(typeof financeModule.applySettings).toBe("function");
    expect(financeModule.requires).toEqual(["pay-run", "approvals"]);
  });
});
