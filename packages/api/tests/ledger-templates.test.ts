import {
  ChartTemplate,
  DIMENSIONS,
  FINANCE_DIMENSION_KINDS,
  TaxCodeSet,
  TaxTreatment,
  chartProblems,
  dimensionsFor,
  type ChartAccount,
} from "@payroll/contract";
import { TAX_TREATMENTS } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import {
  chartTemplate,
  chartTemplates,
  seedTaxCodes,
} from "../src/ledger/templates";
import { createTestDb } from "./helpers/test-db";

/** Appendix A: exactly these accounts carry pay in aggregate. */
const PAY_CONFIDENTIAL = ["1110", "1130", "2110", "2115", "2150", "2210",
  "2220", "2230", "5010", "5020", "5030", "5040", "5090", "5110", "5210",
  "5220", "5230"];

const INSURER_ONLY = ["1140", "2610", "6710", "6720", "6730"];
const BOOKS_ONLY = ["1010", "1310", "1410", "1420", "2310", "2320", "2330",
  "3010", "3020", "4010", "4020", "8010"];
const SUBLEDGER_ONLY = ["1095"];

/** Wording no account or tax code name may carry (spec 3.2, 3.17). */
const BANNED = /recoverable|filing[\s-]*ready|compliant|certified/i;

const codes = (accounts: readonly ChartAccount[]) =>
  accounts.map((a) => a.code);
const find = (id: "bank" | "insurer" | "sme", code: string) =>
  chartTemplate(id).accounts.find((a) => a.code === code)!;

describe("chart templates (data files)", () => {
  it("resolve to three valid templates", () => {
    expect([...chartTemplates().keys()]).toEqual(["bank", "insurer",
      "sme"]);
    for (const t of chartTemplates().values()) {
      expect(ChartTemplate.safeParse(t).success, t.id).toBe(true);
      expect(new Set(codes(t.accounts)).size).toBe(t.accounts.length);
    }
  });

  it("the pay-confidential accounts are exactly the 17 of Appendix A",
    () => {
      for (const t of chartTemplates().values()) {
        const pc = t.accounts.filter((a) => a.class === "pay-confidential")
          .map((a) => a.code).sort();
        expect(pc, t.id).toEqual(PAY_CONFIDENTIAL);
      }
      expect(PAY_CONFIDENTIAL).toHaveLength(17);
    });

  it("the bank chart holds no insurer-only and no books-only account",
    () => {
      const bank = codes(chartTemplate("bank").accounts);
      for (const k of [...INSURER_ONLY, ...BOOKS_ONLY]) {
        expect(bank, k).not.toContain(k);
      }
      for (const k of ["1090", "1095", "1150", "2410", "1160", "4910",
        "6140", "1415"]) expect(bank, k).toContain(k);
    });

  it("the insurer chart is the bank chart plus the commission accounts",
    () => {
      const bank = codes(chartTemplate("bank").accounts);
      const ins = codes(chartTemplate("insurer").accounts);
      expect(ins.filter((c) => !bank.includes(c)).sort())
        .toEqual(INSURER_ONLY);
      expect(bank.filter((c) => !ins.includes(c))).toEqual([]);
    });

  it("the SME chart is books mode: bank, equity, income, tax expense",
    () => {
      const sme = codes(chartTemplate("sme").accounts);
      for (const k of BOOKS_ONLY) expect(sme, k).toContain(k);
      for (const k of [...INSURER_ONLY, ...SUBLEDGER_ONLY]) {
        expect(sme, k).not.toContain(k);
      }
      expect(find("sme", "1090").presentation.books)
        .toEqual({ kind: "net-against", code: "1010" });
    });

  it("accounts opposite their type's natural side state their rules", () => {
    for (const id of ["bank", "insurer", "sme"] as const) {
      const t = chartTemplate(id);
      for (const a of t.accounts.filter((x) => x.contra)) {
        expect(["1090", "1095", "1215", "1225"], a.code).toContain(a.code);
        expect(a.normalSide, a.code).toBe(
          a.type === "asset" ? "credit" : "debit");
        for (const m of a.modes.filter((x) => t.modes.includes(x))) {
          expect(a.presentation[m], `${a.code} ${m}`).toBeDefined();
        }
      }
    }
    const b1090 = find("bank", "1090");
    expect(b1090).toMatchObject({ type: "asset", normalSide: "credit",
      class: "clearing", wrongSide: "block-close" });
    expect(b1090.presentation["sub-ledger"]).toEqual({ kind: "own-line" });
    expect(find("bank", "1095")).toMatchObject({ normalSide: "credit",
      class: "clearing" });
    expect(find("bank", "1215").presentation["sub-ledger"])
      .toEqual({ kind: "net-against", code: "1210" });
    expect(find("bank", "1225").presentation["sub-ledger"])
      .toEqual({ kind: "net-against", code: "1220" });
  });

  it("the F10 fixes: pairs, gain and loss, undetermined fees", () => {
    expect(find("bank", "1150")).toMatchObject({ type: "asset",
      normalSide: "debit" });
    expect(find("bank", "2410")).toMatchObject({ type: "liability",
      normalSide: "credit" });
    expect(find("bank", "4910")).toMatchObject({ type: "income" });
    expect(find("bank", "6140")).toMatchObject({ type: "expense" });
    expect(find("bank", "6410").defaultTaxCode).toBe("UND");
    expect(find("bank", "6230").ctTag).toBe("non-deductible-fine");
    // Staff loans are an asset, not the demo preview's liability.
    expect(find("bank", "1110").type).toBe("asset");
  });

  it("every default tax code is one of the seeded codes", () => {
    const seeded = seedTaxCodes().map((c) => c.code);
    for (const t of chartTemplates().values()) {
      for (const a of t.accounts) {
        if (a.defaultTaxCode !== null) {
          expect(seeded, a.code).toContain(a.defaultTaxCode);
        }
      }
    }
  });

  it("names carry no banned wording, in either language", () => {
    for (const t of chartTemplates().values()) {
      for (const a of t.accounts) {
        expect(BANNED.test(a.name), a.name).toBe(false);
        expect(BANNED.test(a.nameAr), a.nameAr).toBe(false);
      }
    }
    for (const c of seedTaxCodes()) {
      expect(BANNED.test(`${c.name} ${c.nameAr}`), c.code).toBe(false);
    }
  });

  it("Arabic names are present and marked as drafts", () => {
    for (const t of chartTemplates().values()) {
      for (const a of t.accounts) {
        expect(a.nameAr.length, a.code).toBeGreaterThan(0);
        expect(a.nameArReviewed, a.code).toBe(false);
      }
    }
  });

  it("a broken chart is refused, rule by rule", () => {
    const base = chartTemplate("bank");
    const swap = (code: string, over: Partial<ChartAccount>) => ({
      ...base, accounts: base.accounts.map((a) =>
        a.code === code ? { ...a, ...over } : a) });
    const bad = (t: unknown) => ChartTemplate.safeParse(t).success;
    expect(bad(swap("5010", { normalSide: "credit" }))).toBe(false);
    expect(bad(swap("5010", { ctTag: null }))).toBe(false);
    expect(bad(swap("1120", { ctTag: "deductible" })))
      .toBe(false);
    expect(bad(swap("1090", { presentation: {} }))).toBe(false);
    expect(bad(swap("1090", { presentation: { "sub-ledger": {
      kind: "net-against", code: "9999" } } }))).toBe(false);
    expect(bad(swap("1120", { wrongSide: "block-close" }))).toBe(false);
    expect(bad({ ...base, accounts: [...base.accounts,
      base.accounts[0]!] })).toBe(false);
    expect(chartProblems({ modes: base.modes, accounts: base.accounts }))
      .toEqual([]);
  });
});

describe("tax codes", () => {
  it("seed a valid set with exactly one undetermined code", () => {
    const set = seedTaxCodes();
    expect(TaxCodeSet.safeParse(set).success).toBe(true);
    expect(set.filter((c) => c.treatment === "undetermined"))
      .toHaveLength(1);
    expect(set.find((c) => c.code === "RC")).toMatchObject({
      treatment: "reverse-charge" });
    expect(set.map((c) => c.treatment).sort())
      .toEqual([...TaxTreatment.options].sort());
  });

  it("hold no rate: no figure in the seed or the schema", () => {
    const text = JSON.stringify(seedTaxCodes());
    expect(text).not.toMatch(/\d+\s*%|rate["']?\s*:\s*\d/i);
  });

  it("the engine and the contract list the same treatments", () => {
    expect([...TAX_TREATMENTS]).toEqual([...TaxTreatment.options]);
  });

  it("the database list of treatments matches", async () => {
    const db = await createTestDb();
    const [r] = await db.query<{ def: string }>(
      `SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint
       WHERE conrelid = 'tax_codes'::regclass AND contype = 'c'
         AND pg_get_constraintdef(oid) LIKE '%treatment%'`);
    for (const t of TaxTreatment.options) expect(r!.def).toContain(t);
  });
});

describe("dimension registry", () => {
  it("lists the six dimensions; the employee is sealed", () => {
    expect(DIMENSIONS.map((d) => d.key)).toEqual(["branch", "department",
      "cost-centre", "project", "employee", "business-line"]);
    const emp = DIMENSIONS.find((d) => d.key === "employee")!;
    expect(emp.sealed).toBe(true);
    expect(dimensionsFor("pay-confidential")).not.toContain("employee");
    expect(dimensionsFor("normal")).toContain("employee");
  });

  it("branch and cost centre are not available until tenant config has them",
    () => {
      for (const k of ["branch", "cost-centre"]) {
        expect(DIMENSIONS.find((d) => d.key === k)).toMatchObject({
          source: "tenant-org", available: false });
      }
      expect(DIMENSIONS.find((d) => d.key === "department"))
        .toMatchObject({ source: "hr", available: true });
      expect(DIMENSIONS.find((d) => d.key === "business-line"))
        .toMatchObject({ profile: "insurer" });
    });

  it("the stored kinds equal the database check", async () => {
    expect(FINANCE_DIMENSION_KINDS).toEqual(["business-line"]);
    const db = await createTestDb();
    const [r] = await db.query<{ def: string }>(
      `SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint
       WHERE conrelid = 'ledger_dimension_values'::regclass
         AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%kind%'`);
    for (const k of FINANCE_DIMENSION_KINDS) expect(r!.def).toContain(k);
    expect(r!.def).not.toContain("branch");
  });

  it("finance adds no branch, cost-centre, sector or region column",
    async () => {
      const db = await createTestDb();
      const rows = await db.query<{ column_name: string }>(
        `SELECT column_name FROM information_schema.columns
         WHERE table_schema = current_schema()
           AND table_name IN ('ledger_entities', 'ledger_accounts',
             'ledger_ext_map', 'ledger_dimension_values', 'tax_codes')`);
      const names = rows.map((r) => r.column_name);
      for (const bad of ["branch_id", "cost_centre_id", "sector",
        "region", "employee_id", "rate"]) {
        expect(names, bad).not.toContain(bad);
      }
    });
});
