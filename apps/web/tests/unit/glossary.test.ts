import { FORBIDDEN_AR, foldArabic, matchesOf, TERMS } from
  "@payroll/glossary";
import { describe, expect, it } from "vitest";

const OFFICIAL = new RegExp("^https://(uaelegislation\\.gov\\.ae|" +
  "(www\\.)?mohre\\.gov\\.ae|gpssa\\.gov\\.ae|tax\\.gov\\.ae|" +
  "centralbank\\.ae|rulebook\\.centralbank\\.ae)/");

const strip = (s: string): string =>
  s.replace(/[\u064B-\u065F\u0670]/g, "");
const approved = FORBIDDEN_AR.find((g) => g.id === "approved")!;

describe("Arabic glossary", () => {
  it("has unique ids", () => {
    const ids = TERMS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("quotes an official Arabic page for every sourced term", () => {
    for (const t of TERMS.filter((x) => x.status === "sourced")) {
      expect(t.ar, t.id).not.toBeNull();
      expect(t.sources.length, t.id).toBeGreaterThan(0);
      for (const s of t.sources) {
        expect(s.url, t.id).toMatch(OFFICIAL);
        expect(/\p{Script=Arabic}/u.test(s.quote), t.id).toBe(true);
      }
    }
  });

  it("finds the Arabic term inside a quote, as printed", () => {
    for (const t of TERMS.filter((x) => x.status === "sourced")) {
      const inQuote = t.sources.some((s) =>
        strip(s.quote).includes(strip(t.ar ?? "\u0000")));
      expect(inQuote, `${t.id}: ${t.ar}`).toBe(true);
    }
  });

  it("keeps unverified terms free of an Arabic claim and of sources", () => {
    for (const t of TERMS.filter((x) => x.status === "unverified")) {
      expect(t.ar, t.id).toBeNull();
      expect(t.sources, t.id).toEqual([]);
    }
  });

  it("gives product decisions no legal quote and an avoid list", () => {
    const d = TERMS.filter((x) => x.status === "product-decision");
    expect(d.map((t) => t.id).sort())
      .toEqual(["book", "decline", "send-back", "sign-off"]);
    for (const t of d) {
      expect(t.sources, t.id).toEqual([]);
      expect((t.avoid ?? []).length, t.id).toBeGreaterThan(0);
    }
  });

  it("never uses an approval word as a decision word", () => {
    for (const t of TERMS.filter((x) => x.category === "decision")) {
      if (t.ar === null) continue;
      expect(matchesOf(approved, foldArabic(t.ar)), t.id).toEqual([]);
    }
  });

  it("flags every word on an avoid list as approval wording", () => {
    for (const t of TERMS) {
      for (const w of t.avoid ?? []) {
        if (w === "عدم الموافقة") continue;
        expect(matchesOf(approved, foldArabic(w)), `${t.id}: ${w}`)
          .not.toEqual([]);
      }
    }
  });

  it("covers the terms the brief names", () => {
    const ids = new Set(TERMS.map((t) => t.id));
    for (const id of ["end-of-service-gratuity", "basic-salary",
      "allowances", "deductions", "wps", "probation", "notice-period",
      "emiratisation", "annual-leave", "sick-leave", "sign-off", "book",
      "decline", "payslip", "iban", "vat", "tax-invoice", "credit-note"]) {
      expect(ids.has(id), id).toBe(true);
    }
  });
});
