import { forbidden, type Flat } from "@payroll/glossary";
import { describe, expect, it } from "vitest";
import { AR, EN } from "../../src/marketing/words";

/**
 * The Marketing wording, English and Arabic: same keys, same
 * {placeholders}, Arabic filled in, and none of the words the product
 * never uses (approval wording, claims of compliance, certification or
 * a guarantee, prices). Generic over every key of every area file, so
 * it keeps working as the screens add words.
 */
const en = EN as Record<string, string>;
const ar = AR as Record<string, string>;
const keys = Object.keys(en).sort();
const holders = (t: string): string[] =>
  [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();

const APPROVAL = /\bapprov(?:e|es|ed|ing|al|als)\b/i;
const CLAIM = new RegExp("\\b(compliant|compliance|certified|" +
  "certification|guarantee[ds]?)\\b", "i");
const PRICE = new RegExp("(?:\\b(?:AED|Dhs?|USD)\\s?\\d|[$€£]\\s?\\d|" +
  "\\d[\\d,.]*\\s?(?:AED|Dhs?|USD|dirhams?|درهم|د\\.إ))", "i");

describe("marketing words: parity", () => {
  it("has words, and the same keys in both languages", () => {
    expect(keys.length).toBeGreaterThan(100);
    expect(Object.keys(ar).sort()).toEqual(keys);
  });

  it("same placeholders in both languages", () => {
    const bad = keys.filter((k) =>
      holders(en[k]!).join() !== holders(ar[k]!).join());
    expect(bad).toEqual([]);
  });

  it("no empty string in either language", () => {
    expect(keys.filter((k) => ar[k]!.trim() === "")).toEqual([]);
    expect(keys.filter((k) => en[k]!.trim() === "")).toEqual([]);
  });

  it("Arabic is Arabic where the English has letters", () => {
    const plain = (s: string): string =>
      s.replace(/\{\w+\}|utm_\w+/g, "");
    const bad = keys.filter((k) => /[A-Za-z]{4}/.test(plain(en[k]!)) &&
      !/[؀-ۿ]/.test(ar[k]!));
    expect(bad).toEqual([]);
  });

  it("keys are prefixed by their area", () => {
    const ok = /^(core|cmp|tpl|aud|frm|lnk|led|evt|cal|prf|ovw)\./;
    expect(keys.filter((k) => !ok.test(k))).toEqual([]);
  });
});

describe("marketing words: never said", () => {
  it("no approval wording in English", () => {
    expect(keys.filter((k) => APPROVAL.test(en[k]!))).toEqual([]);
  });

  it("no forbidden Arabic word (glossary, as the catalogue)", () => {
    const flat: Flat = Object.fromEntries(keys.map((k) => [k, ar[k]!]));
    const hits = forbidden(flat, "ar", new Set())
      .filter((f) => f.kind !== "ar-wps").map((f) => `${f.kind} ${f.key}`);
    expect(hits).toEqual([]);
  });

  it("no claim of compliance, certification or a guarantee", () => {
    expect(keys.filter((k) => CLAIM.test(en[k]!))).toEqual([]);
    const ARCLAIM = /مضمون|ضمان|معتمد|متوافق مع/;
    expect(keys.filter((k) => ARCLAIM.test(ar[k]!))).toEqual([]);
  });

  it("no price or currency amount in either language", () => {
    expect(keys.filter((k) => PRICE.test(en[k]!) || PRICE.test(ar[k]!)))
      .toEqual([]);
  });

  it("the scan itself catches what it should", () => {
    expect(APPROVAL.test("Approved by the manager")).toBe(true);
    expect(CLAIM.test("fully compliant")).toBe(true);
    expect(PRICE.test("from AED 50")).toBe(true);
    expect(PRICE.test("120 دهم")).toBe(false);
    expect(PRICE.test("120 درهم")).toBe(true);
    expect(holders("Hi {a} {b}")).toEqual(["a", "b"]);
  });
});
