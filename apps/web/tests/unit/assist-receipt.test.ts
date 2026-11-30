import { describe, expect, it } from "vitest";
import { amountToFils, amountsIn, showFils }
  from "../../src/assist/receipt/amount";
import { CATEGORY_RULES, guessCategory }
  from "../../src/assist/receipt/category";
import { findDate } from "../../src/assist/receipt/dates";
import { parseReceipt, readCount } from "../../src/assist/receipt/parse";
import { SAMPLES, sampleById } from "../../src/assist/receipt/samples";
import { buildDemoSource } from "../../src/demo/data/adapter";

const KINDS = buildDemoSource().at({}).more.expenseKinds;

const sample = (id: string) => parseReceipt(sampleById(id)!.text);

describe("amounts are integer fils", () => {
  it.each([
    ["1,234.50", 123450n], ["1.234,50", 123450n], ["1234.5", 123450n],
    ["12,50", 1250n], ["12.5", 1250n], ["100", 10000n], ["0.05", 5n],
    ["٣٫٥٠", 350n], ["١٬٢٣٤٫٥٠", 123450n], ["12.345", 1234500n],
  ])("reads %s", (text, fils) => {
    expect(amountToFils(text)).toBe(fils);
  });

  it.each(["", "abc", "1,2,3", "-5", "1234567890", "12.5.5.5x"])(
    "refuses %j", (text) => {
      expect(amountToFils(text)).toBeNull();
    });

  it("finds amounts, leaving out percentages and long numbers", () => {
    const f = amountsIn("VAT 5%   4.29");
    expect(f.map((x) => x.fils)).toEqual([429n]);
    expect(amountsIn("TRN 100234567800003 total 9.00").map((x) =>
      x.fils)).toEqual([900n]);
    expect(amountsIn("ضريبة ٥٪: ٢٫٩٠").map((x) => x.fils)).toEqual([290n]);
  });

  it("shows fils with separators", () => {
    expect(showFils(123450n)).toBe("1,234.50");
    expect(showFils(5n)).toBe("0.05");
  });
});

describe("dates", () => {
  it.each([
    ["Date 2026-10-08", "2026-10-08", "found"],
    ["15/10/2026", "2026-10-15", "found"],
    ["09/10/2026", "2026-10-09", "guessed"],
    ["10/15/2026", "2026-10-15", "found"],
    ["03/10/26", "2026-10-03", "guessed"],
    ["3 October 2026", "2026-10-03", "found"],
    ["12 Nov 2026", "2026-11-12", "found"],
    ["٣ أكتوبر ٢٠٢٦", "2026-10-03", "found"],
    ["٠٩/١٠/٢٠٢٦", "2026-10-09", "guessed"],
  ])("reads %s", (text, iso, conf) => {
    const d = findDate(text);
    expect([d?.value, d?.confidence]).toEqual([iso, conf]);
  });

  it("refuses a day that is not on the calendar", () => {
    expect(findDate("2026-02-30")).toBeNull();
    expect(findDate("31/02/2026")).toBeNull();
    expect(findDate("no date here")).toBeNull();
  });
});

describe("the four sample receipts", () => {
  it("has four, each with text", () => {
    expect(SAMPLES).toHaveLength(4);
    for (const s of SAMPLES) expect(s.text.length).toBeGreaterThan(20);
  });

  it("taxi: a total, no VAT, a category guess", () => {
    const p = sample("taxi");
    expect([p.total.value, p.total.confidence]).toEqual([4600n, "found"]);
    expect([p.date.value, p.date.confidence]).toEqual(["2026-10-15",
      "found"]);
    expect([p.currency.value, p.currency.confidence]).toEqual(["AED",
      "found"]);
    expect([p.merchant.value, p.merchant.confidence]).toEqual([
      "Sandstone Cab Co.", "guessed"]);
    expect([p.category.value, p.category.confidence]).toEqual([
      "Taxi and parking", "guessed"]);
    expect(p.vat.confidence).toBe("missing");
  });

  it("meal: the VAT is the printed one, never worked out", () => {
    const p = sample("meal");
    expect([p.merchant.value, p.merchant.confidence]).toEqual([
      "Palm Terrace Kitchen", "found"]);
    expect([p.total.value, p.vat.value]).toEqual([14490n, 690n]);
    expect([p.vat.confidence, p.date.value]).toEqual(["found",
      "2026-10-08"]);
    expect(p.category.value).toBe("Client meal");
  });

  it("Arabic: Arabic digits and decimals read as fils", () => {
    const p = sample("arabic");
    expect([p.total.value, p.vat.value]).toEqual([6090n, 290n]);
    expect([p.date.value, p.date.confidence]).toEqual(["2026-10-09",
      "guessed"]);
    expect(p.merchant.value).toBe("مكتبة الواحة للقرطاسية");
    expect(p.currency.value).toBe("AED");
    expect(p.category.value).toBe("Office supplies");
  });

  it("no total: the total is missing, not invented", () => {
    const p = sample("no-total");
    expect([p.total.value, p.total.confidence]).toEqual([null,
      "missing"]);
    expect([p.date.value, p.date.confidence]).toEqual(["2026-10-03",
      "found"]);
    expect(p.currency.confidence).toBe("guessed");
    expect(readCount(p)).toBeLessThan(6);
  });

  it("empty text gives a field of every kind, all missing but AED", () => {
    const p = parseReceipt("");
    expect(p.total.confidence).toBe("missing");
    expect(p.merchant.confidence).toBe("missing");
    expect(p.currency.confidence).toBe("guessed");
  });
});

describe("total and VAT edge cases", () => {
  it("takes the last total line, not the subtotal or the VAT", () => {
    const p = parseReceipt("Cafe Zed\nSubtotal 10.00\nVAT 5% 0.50\n" +
      "Total 10.50");
    expect([p.total.value, p.vat.value]).toEqual([1050n, 50n]);
  });

  it("a VAT larger than the total is refused", () => {
    const p = parseReceipt("Shop\nVAT 99.00\nTotal 10.00");
    expect(p.vat.confidence).toBe("missing");
  });

  it("a single AED-marked amount is a guess, several are missing", () => {
    expect(parseReceipt("Shop\nPaid AED 12.00").total).toMatchObject({
      value: 1200n, confidence: "guessed" });
    expect(parseReceipt("Shop\nA AED 12.00\nB AED 3.00").total
      .confidence).toBe("missing");
  });

  it("another currency is found, not converted", () => {
    expect(parseReceipt("Shop\nTotal USD 12.00").currency.value)
      .toBe("USD");
  });
});

describe("category rules", () => {
  it("every kind is one the expense form offers", () => {
    for (const r of CATEGORY_RULES) expect(KINDS).toContain(r.kind);
  });

  it("picks the kind with the most matching words", () => {
    expect(guessCategory("Careem ride parking")?.kind)
      .toBe("Taxi and parking");
    expect(guessCategory("hello")).toBeNull();
  });
});
