import { resolveSector, type TenantConfig } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { createT, errorText, flatten } from "../../src/i18n/t";
import { en } from "../../src/i18n/en";
import { ar } from "../../src/i18n/ar";
import { wpsPage } from "../../src/setup/rules/pages";
import { demoCompany } from "../../src/tenant/company";
import { fileFormat, paySub, readyText } from "../../src/tenant/salary";
import {
  setTenantConfig,
  tenantConfig,
  tenantIdOf,
  words,
  wps,
} from "../../src/tenant/tenant";

/**
 * T8 of the tenant spec: the salary-file route is a tri-state setting.
 * `excluded` (the demo bank) and `unconfirmed` (the insurer) show a
 * plain salary file with no WPS, SIF or Wage Protection wording;
 * `required` shows all of it (the guard against hiding too much). The
 * product states no value as lawful: the client decides.
 */
const FORBIDDEN_EN = /Wage Protection|\bWPS\b|\bSIF\b/;
const FORBIDDEN_AR = /نظام حماية الأجور|\bWPS\b|\bSIF\b/;

const bank = (): TenantConfig => resolveSector("bank");
const insurer = (): TenantConfig => resolveSector("insurer");
const sme = (): TenantConfig => resolveSector("sme");

afterEach(() => setTenantConfig(null));

/** Catalogue keys that exist only for the `required` route. */
const REQUIRED_ONLY = new Set(["payrun.paySubWps", "payrun.readyWps",
  "errors.COMPANY_WPS_SETTINGS_MISSING"]);

describe("the demo bank is the default tenant", () => {
  it("is the bank, with the salary file excluded", () => {
    expect(tenantConfig().sector.profile).toBe("bank");
    expect(wps()).toBe("excluded");
    expect(words().theEmployer).toBe("the bank");
    expect(words().payrollBank).toBe("the bank");
    expect(words().employer).toBe("Zarqan Demo Bank");
  });

  it("?tenant= picks a bundled pack, else the default", () => {
    expect(tenantIdOf("")).toBe("zarqan");
    expect(tenantIdOf("?tenant=zarqan")).toBe("zarqan");
    expect(tenantIdOf("?tenant=nobody")).toBe("zarqan");
  });
});

for (const [name, make] of [["excluded (the bank)", bank],
  ["unconfirmed (the insurer)", insurer]] as const) {
  describe(`salary file route ${name}`, () => {
    it("the Pay step has no WPS, SIF or Wage Protection wording", () => {
      setTenantConfig(make());
      const t = createT("en");
      expect(wps()).not.toBe("required");
      expect(paySub(t)).toMatch(/^The salary file to upload to /);
      expect(paySub(t)).not.toMatch(FORBIDDEN_EN);
      expect(readyText(t, "Some Bank")).not.toMatch(FORBIDDEN_EN);
      expect(readyText(t, "Some Bank")).not.toMatch(/MOHRE/);
      expect(fileFormat()).toBe("");
      const ta = createT("ar");
      expect(paySub(ta)).not.toMatch(FORBIDDEN_AR);
    });

    it("the setup page shows no due date, fine or WPS file", () => {
      setTenantConfig(make());
      const page = wpsPage(buildDemoData());
      expect(JSON.stringify(page)).not.toMatch(FORBIDDEN_EN);
      expect(page.groups.map((g) => g.title)).not.toContain("Dates");
    });

    it("the data is a plain salary file, with the same numbers", () => {
      setTenantConfig(make());
      const c = demoCompany();
      expect(c.salaryRoute).toBe("plain");
      expect(c.sif.fileName).not.toMatch(FORBIDDEN_EN);
      expect(c.sif.total).toBe(buildDemoDataTotal());
    });

    it("the missing-settings error says nothing about WPS", () => {
      setTenantConfig(make());
      const msg = errorText({ code: "COMPANY_WPS_SETTINGS_MISSING" },
        createT("en"));
      expect(msg).not.toMatch(FORBIDDEN_EN);
      expect(msg).toContain("routing code");
    });

    it("every other catalogue string is clean, English and Arabic", () => {
      setTenantConfig(make());
      const bad: string[] = [];
      for (const [lang, cat, re] of [["en", en, FORBIDDEN_EN],
        ["ar", ar, FORBIDDEN_AR]] as const) {
        for (const [key, v] of Object.entries(flatten(cat))) {
          if (REQUIRED_ONLY.has(key)) continue;
          const text = typeof v === "string" ? v : Object.values(v)
            .join(" ");
          if (re.test(text)) bad.push(`${lang} ${key}`);
        }
      }
      expect(bad).toEqual([]);
    });
  });
}

describe("salary file route required (an SME)", () => {
  it("keeps every piece of WPS wording (no over-hiding)", () => {
    setTenantConfig(sme());
    const t = createT("en");
    expect(wps()).toBe("required");
    expect(paySub(t)).toContain("Wage Protection System");
    expect(paySub(createT("ar"))).toMatch(FORBIDDEN_AR);
    expect(readyText(t, "the payroll bank")).toContain("MOHRE");
    expect(fileFormat()).toBe("SIF");
    const page = wpsPage(buildDemoData());
    expect(page.lede).toContain("WPS file");
    expect(page.groups.map((g) => g.title)).toContain("Dates");
    expect(errorText({ code: "COMPANY_WPS_SETTINGS_MISSING" }, t))
      .toContain("WPS employer id");
  });

  it("builds the WPS file and its statement vocabulary", () => {
    setTenantConfig(sme());
    const c = demoCompany();
    expect(c.salaryRoute).toBe("wps");
    expect(c.sif.fileName).toMatch(/\.SIF$/);
  });
});

/** The October salary total, the same for every route. */
function buildDemoDataTotal(): bigint {
  setTenantConfig(sme());
  const total = demoCompany().sif.total;
  setTenantConfig(bank());
  return total;
}
