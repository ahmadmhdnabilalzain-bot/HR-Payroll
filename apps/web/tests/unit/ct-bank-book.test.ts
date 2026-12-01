import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL } from "../../src/demo/state";
import { ctView, type CtView } from "../../src/taxreturns/ct";
import { ctLines } from "../../src/taxreturns/explain-ct";
import type { Ctx } from "../../src/taxreturns/explain-vat";
import { provisionOf } from "../../src/taxreturns/provision";
import { sayIn } from "../../src/taxreturns/words";

/**
 * In a financial-services book (mode S) the corporate tax expense account
 * is not on the chart, so the register shows no provision amount and no
 * account name at all. The books mode control still shows the row.
 */
const AS_OF = buildDemoData().payCalendar().asOf;

/** The register's view with tax to provide (the amount is the point). */
function taxed(): CtView {
  const v = ctView([], INITIAL.taxReturns, AS_OF);
  return { ...v, result: { ...v.result, taxAfterRelief: 2_946_000n } };
}

const c: Ctx = { say: sayIn("en"), lang: "en", who: (id) => id,
  day: (x) => x, period: "Y1" };

describe("the bank book shows no corporate tax provision", () => {
  it("has no provision row, amount or account name in mode S", () => {
    const v = taxed();
    const lines = ctLines(v, c, provisionOf(v, [], [], "S"));
    expect(lines.some((l) => l.id === "prov")).toBe(false);
    const text = JSON.stringify(lines, (_k, x) => typeof x === "bigint"
      ? x.toString() : x);
    expect(text.includes("8010")).toBe(false);
    expect(text.includes("Corporate tax expense")).toBe(false);
    // The tax after relief row is the tax itself, shown in every book;
    // what must not show here is the provision row and its accounts.
  });

  it("control: books mode shows the provision row with its accounts", () => {
    const v = taxed();
    const lines = ctLines(v, c, provisionOf(v, [], [], "B"));
    expect(lines.some((l) => l.id === "prov")).toBe(true);
    expect(JSON.stringify(lines, (_k, x) => typeof x === "bigint"
      ? x.toString() : x).includes("8010")).toBe(true);
  });
});
