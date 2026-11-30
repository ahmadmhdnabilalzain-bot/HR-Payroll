import { describe, expect, it } from "vitest";
import { INPUT_KEYS, MERGE_FIELDS } from "@payroll/contract";
import { amountWordsValues } from "../src/letters/amount-words";
import { mergeTemplate, segmentsText, validateTemplateBody }
  from "../src/letters/merge";
import { buildMergeValues, type MergeSource } from "../src/letters/values";

const base = (inputs: Record<string, string>, lang: "en" | "ar" = "en")
  : MergeSource => ({ company: { name: "Zarqan Demo Bank", nameAr: "ز" },
  employee: null, departmentName: null, issuerName: "Issuer", inputs,
  letterDate: "2026-11-30", letterId: "L-1", lang, includeSalary: false });

describe("amount in words for letters", () => {
  it("gives English, Arabic and the letter's own language", () => {
    const v = amountWordsValues({ "input.amount": "9500.50" }, "ar",
      "2026-11-30");
    expect(v["input.amountWordsEn"]).toBe(
      "Nine thousand five hundred dirhams and fifty fils");
    expect(v["input.amountWordsAr"]).toBe(
      "تسعة آلاف وخمسمئة درهم وخمسون فلساً");
    expect(v["input.amountWords"]).toBe(v["input.amountWordsAr"]);
    expect(amountWordsValues({ "input.amount": "10" }, "en", "2026-11-30")
      ["input.amountWords"]).toBe("Ten dirhams");
  });

  it("gives nothing when no amount is typed (policy default: off)", () => {
    expect(amountWordsValues({}, "en", "2026-11-30")).toEqual({});
    expect(amountWordsValues({ "input.amount": " " }, "en", "2026-11-30"))
      .toEqual({});
  });

  it("refuses an amount above the limit as a validation error", () => {
    expect(() => amountWordsValues({ "input.amount": "9999999999.00" },
      "en", "2026-11-30")).toThrowError(
      expect.objectContaining({ code: "VALIDATION_FAILED" }));
  });

  it("fields are known, typed inputs, and not salary fields", () => {
    for (const k of ["input.amount", "input.amountWords",
      "input.amountWordsEn", "input.amountWordsAr"]) {
      expect(INPUT_KEYS).toContain(k);
      expect(MERGE_FIELDS.find((f) => f.key === k)?.salary).toBe(false);
    }
  });

  it("merges into a template that uses them", () => {
    const body = { title: "Payment",
      paragraphs: ["Pay {{ input.amount }} ({{ input.amountWords }})."] };
    expect(validateTemplateBody(body).usesSalary).toBe(false);
    const v = buildMergeValues(base({ "input.amount": "125.00" }));
    expect(segmentsText(mergeTemplate(body, v).paragraphs[0]!)).toBe(
      "Pay AED 125.00 (One hundred and twenty-five dirhams).");
    const ar = buildMergeValues(base({ "input.amount": "2.00" }, "ar"));
    expect(ar["input.amountWords"]).toBe("درهمان");
  });

  it("words always follow the figure: typed words are dropped", () => {
    const v = buildMergeValues(base({ "input.amount": "1.00",
      "input.amountWords": "Ten million" }));
    expect(v["input.amountWords"]).toBe("One dirham");
    const none = buildMergeValues(base({ "input.amountWords": "x" }));
    expect(none["input.amountWords"]).toBeUndefined();
  });

  it("leaves today's values unchanged when no amount is typed", () => {
    const v = buildMergeValues(base({ "input.purpose": "Bank" }));
    expect(Object.keys(v).sort()).toEqual(["company.name", "company.nameAr",
      "input.purpose", "issuer.name", "letter.date", "letter.reference"]);
  });
});
