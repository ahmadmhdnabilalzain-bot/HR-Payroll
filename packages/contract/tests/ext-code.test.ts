import { describe, expect, it } from "vitest";
import { FinanceEntitySettings, extCodeSchema } from "../src";

describe("extCodeSchema", () => {
  it("accepts plain codes, a blank and Arabic text", () => {
    for (const c of ["", "4010", "ACC-12", "GL/4100", "A=B", "x-y",
      "حساب ١٢", "a".repeat(40)]) {
      expect(extCodeSchema.safeParse(c).success, c).toBe(true);
    }
  });

  it("refuses a leading formula character, full-width forms included",
    () => {
      for (const c of ["=1+1", "+SUM(A1)", "-2", "@x", " x", "\tx", "\rx",
        "\nx", "＝x", "＋x", "－x", "＠x"]) {
        expect(extCodeSchema.safeParse(c).success, JSON.stringify(c))
          .toBe(false);
      }
    });

  it("refuses a control character anywhere, and a long code", () => {
    for (const c of ["a\nb", "a\u0007b", "ab\u007f", "a\u0085b"]) {
      expect(extCodeSchema.safeParse(c).success, JSON.stringify(c))
        .toBe(false);
    }
    expect(extCodeSchema.safeParse("a".repeat(41)).success).toBe(false);
  });

  it("is the schema the entity settings use", () => {
    const base = { code: "MAIN", name: "Main", nameAr: null,
      mode: "sub-ledger", fiscalYearStart: 1, vatTaxYearEnd: null,
      lockPolicy: "strict", glExportTarget: null,
      apportionmentMethod: null };
    const ok = FinanceEntitySettings.safeParse({ ...base,
      extMap: { "4010": { "client-gl": "ACC-12" } } });
    const bad = FinanceEntitySettings.safeParse({ ...base,
      extMap: { "4010": { "client-gl": "=cmd" } } });
    expect(ok.success).toBe(true);
    expect(bad.success).toBe(false);
  });
});
