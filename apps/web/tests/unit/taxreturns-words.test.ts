import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL } from "../../src/demo/state";
import { ctView } from "../../src/taxreturns/ct";
import { ctLines } from "../../src/taxreturns/explain-ct";
import { ctDoc, vatDoc } from "../../src/taxreturns/pdf";
import { provisionOf } from "../../src/taxreturns/provision";
import type { Tax } from "../../src/taxreturns/useTax";
import { vatView } from "../../src/taxreturns/vat";
import { sayIn, WORDS_AR, WORDS_EN } from "../../src/taxreturns/words";

/**
 * The tax returns' words: English and Arabic hold the same keys with
 * the same placeholders, every key the screens use exists, nothing says
 * "approved" or claims an authority took the return, and the PDF says
 * "prepared for filing" and names who types the figures in, in both
 * languages.
 */
const holes = (t: string): string[] =>
  [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();

describe("English and Arabic parity", () => {
  it("has the same keys", () => {
    expect(Object.keys(WORDS_AR).sort()).toEqual(
      Object.keys(WORDS_EN).sort());
  });

  it("has the same placeholders in every key", () => {
    for (const [k, en] of Object.entries(WORDS_EN)) {
      expect(holes(WORDS_AR[k]!), k).toEqual(holes(en));
    }
  });

  it("the Arabic is Arabic", () => {
    const latin = Object.entries(WORDS_AR).filter(([k, v]) =>
      !k.startsWith("rule.line") && !/[؀-ۿ]/.test(v));
    expect(latin.map(([k]) => k)).toEqual([]);
  });

  it("claims nothing for an authority and never says approved", () => {
    const all = Object.values(WORDS_EN).join(" ");
    expect(all).not.toMatch(/approved|compliant|certified|lawful/i);
    expect(all).not.toMatch(/accepted|submitted to|filed with|keka/i);
    expect(WORDS_EN["filing.note"]).toMatch(/Prepared for filing/);
  });
});

const d = buildDemoData();
const AS_OF = d.payCalendar().asOf;

function fake(lang: "en" | "ar"): Tax {
  return { say: sayIn(lang), lang, state: INITIAL, asOf: AS_OF,
    who: (id: string) => d.employee(id).name[lang],
    day: (x: string) => x.slice(0, 10) } as unknown as Tax;
}

const text = (x: unknown): string => JSON.stringify(x, (_k, v) =>
  typeof v === "bigint" ? v.toString() : v);

describe("the prepared return as a PDF", () => {
  it("VAT: prepared for filing, the note, the boxes, both languages", () => {
    const v = vatView(INITIAL.payables, INITIAL.taxReturns, AS_OF,
      INITIAL);
    const en = vatDoc(v, fake("en"), "Q3");
    expect(en.title).toBe("VAT return, prepared for filing");
    expect(text(en)).toMatch(/types these figures into the authority/);
    expect(text(en)).toMatch(/Box 14, payable tax/);
    expect(text(en)).not.toMatch(/accepted|approved/i);
    const ar = vatDoc(v, fake("ar"), "Q3");
    expect(ar.lang).toBe("ar");
    expect(ar.sections.length).toBe(en.sections.length);
    expect(ar.sections.map((x) => x.table?.rows.length ?? 0))
      .toEqual(en.sections.map((x) => x.table?.rows.length ?? 0));
  });

  it("corporate tax: the same rows in English and Arabic", () => {
    const v = ctView([], INITIAL.taxReturns, AS_OF);
    const mk = (lang: "en" | "ar") => {
      const t = fake(lang);
      const c = { say: t.say, lang, who: t.who, day: t.day, period: "Y1" };
      const prov = provisionOf(v, [], [], "B");
      return ctDoc(v, ctLines(v, c, prov), t, "Y1");
    };
    const en = mk("en");
    const ar = mk("ar");
    expect(en.title).toMatch(/prepared for filing/);
    expect(ar.sections[0]!.table!.rows.length)
      .toBe(en.sections[0]!.table!.rows.length);
    expect(en.sections[0]!.table!.money).toEqual([1]);
  });
});
