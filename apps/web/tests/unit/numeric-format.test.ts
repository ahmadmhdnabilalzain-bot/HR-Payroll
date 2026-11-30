import { describe, expect, it } from "vitest";
import { fils as toFils } from "@payroll/engine";
import { formatMoney, MINUS, moneyParts } from "../../src/i18n/format";

const fils = (n: string) => toFils(BigInt(n));

describe("numeric formatting", () => {
  it("groups in threes with a point before two fils", () => {
    expect(formatMoney(fils("93373094"), "en")).toBe("AED 933,730.94");
    expect(moneyParts(fils("93373094"))).toMatchObject(
      { whole: "933,730", frac: "94" });
    expect(formatMoney(fils("500"), "en")).toBe("AED 5.00");
  });

  it("keeps the typographic minus U+2212, never a hyphen", () => {
    const t = formatMoney(fils("-1966906"), "en");
    expect(t).toBe(`${MINUS}AED 19,669.06`);
    expect(t).not.toContain("-");
    expect(MINUS).toBe("−");
  });

  it("writes a plus only on a rise, and Western digits in Arabic", () => {
    expect(moneyParts(fils("500"), true).sign).toBe("+");
    expect(moneyParts(fils("-500"), true).sign).toBe(MINUS);
    expect(formatMoney(fils("93373094"), "ar")).toMatch(/933,730\.94/);
  });
});
