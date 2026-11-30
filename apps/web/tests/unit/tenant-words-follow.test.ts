import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { SHIPPED_WORDS } from "@payroll/demo-data/workforce";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { createT, flatten } from "../../src/i18n/t";
import { en } from "../../src/i18n/en";
import { ar } from "../../src/i18n/ar";
import { setTenantConfig, wordVars } from "../../src/tenant/tenant";

/**
 * The words the demo text says follow the tenant (spec 8.2, T2 and
 * T3, and the derivation half of T6). A tenant is built from the
 * demo bank's pack with every word set to a marker nothing says
 * today; a string that still carries the bank's own word, where the
 * marker belongs, is a literal that was not migrated.
 *
 * Left on purpose, each with its reason, and pinned here so the list
 * only shrinks:
 *  - catalogue keys whose Arabic cannot take the word (an indefinite
 *    form, "ملف رواتب", or a plural) or whose Arabic is a different
 *    sentence: the English literal stays so the two keep one set of
 *    placeholders;
 *  - the salary-file word inside tables the data package builds when a
 *    module loads is read lazily (words-load.test.ts), so none is left
 *    there.
 */
const base = (): TenantConfig => {
  const r = resolvePack(PACKS["zarqan"]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};

/** The demo bank's words, with a marker where the tenant's would be. */
function marked(): TenantConfig {
  const c = base();
  const w = { ...c.words, salaryFile: "payment file",
    SalaryFile: "Payment file", theEmployer: "the firm",
    TheEmployer: "The firm", payrollBank: "the clearing bank",
    ThePayrollBank: "The clearing bank" };
  return { ...c, words: w };
}

const text = (v: unknown): string => typeof v === "string" ? v
  : Object.values(v as Record<string, string>).join(" | ");

/** Catalogue keys that keep a literal "salary file" (see above). */
const LEFT_SALARY_FILE_EN = [
  "home.signedOffNote", "home.statusFile", "payrun.fileHeadline",
  "reports.filesBlurb", "reports.filesTitle", "swIntelPay.hubJobWps",
  "swPay.setPayByTail", "swProMeDocs.helpRunS3", "swReports.ipLede",
  "welcome.s5Body",
];
/** The one catalogue key that keeps "the bank" for the payroll bank:
 * its Arabic is a different sentence that names the demo bank. */
const LEFT_THE_BANK_EN = [
  "home.routingNote", "swIntelGov.wsUseBank", "swIntelPay.hubJobWps",
  "swIntelPay.pageWps", "swIntelPay.wpsBankCodes", "swIntelPay.wpsSource",
  "swOkrOps.okrDepsLede",
];

afterEach(() => setTenantConfig(null));

describe("the data package's shipped words are the bank pack's", () => {
  it("equal, so a test with no tenant reads the reference bank", () => {
    const w = base().words;
    expect(SHIPPED_WORDS).toEqual({ theEmployer: w.theEmployer,
      TheEmployer: w.TheEmployer, payrollBank: w.payrollBank,
      ThePayrollBank: w.ThePayrollBank, salaryFile: w.salaryFile,
      SalaryFile: w.SalaryFile, hq: w.hq });
  });
});

describe("the English catalogue says the tenant's words", () => {
  it("no salary file or client-bank literal beyond the listed keys", () => {
    setTenantConfig(marked());
    const t = createT("en");
    const flat = flatten(en);
    const sf: string[] = [];
    const tb: string[] = [];
    for (const [key, v] of Object.entries(flat)) {
      const shown = text(v).replace(/\{(\w+)\}/g, (all, n: string) =>
        wordVars("en")[n] ?? all);
      if (/salary file/i.test(shown)) sf.push(key);
      if (/\bthe bank\b(?! (?:letter|details|account|statement|ref))/i
        .test(shown)) tb.push(key);
    }
    expect(sf.sort()).toEqual(LEFT_SALARY_FILE_EN);
    expect(tb.sort()).toEqual(LEFT_THE_BANK_EN);
    // A migrated key reads the marker.
    expect(t("home.primaryOpenPay")).toBe("Open the payment file");
    expect(t("payrun.showText"))
      .toBe("Show the file as the clearing bank receives it");
    expect(t("reports.filesNote")).toBe("The clearing bank checks each " +
      "file again when it is uploaded.");
  });

  it("the Arabic carries the same placeholders (one word per key)", () => {
    const e = flatten(en);
    const a = flatten(ar);
    const ph = (v: unknown): string => [...new Set(text(v)
      .match(/\{\w+\}/g) ?? [])].sort().join(",");
    for (const k of [...LEFT_SALARY_FILE_EN].concat(["payrun.paySub",
      "payrun.showText", "reports.filesNote", "welcome.s1Body"])) {
      expect(ph(a[k]), k).toBe(ph(e[k]));
    }
  });
});

describe("the demo data says the tenant's words", () => {
  it("no salary file or client word where the marker belongs", () => {
    setTenantConfig(marked());
    const hit = new Set<string>();
    const walk = (v: unknown, path: string, seen: Set<unknown>): void => {
      if (typeof v === "string") {
        if (/salary file/i.test(v)) hit.add(`${path}: ${v.slice(0, 60)}`);
        return;
      }
      if (typeof v === "function") {
        if (v.length !== 0 || seen.has(v)) return;
        seen.add(v);
        try { walk((v as () => unknown)(), `${path}()`, seen); } catch {
          /* an accessor that needs an argument is not read */
        }
        return;
      }
      if (v === null || typeof v !== "object" || seen.has(v)) return;
      seen.add(v);
      for (const [k, x] of Object.entries(v)) {
        walk(x, path === "" ? k : `${path}.${k}`, seen);
      }
    };
    walk(buildDemoData(), "", new Set());
    // The sentence is the tenant's word wherever the data says it.
    expect([...hit]).toEqual([]);
  });
});
