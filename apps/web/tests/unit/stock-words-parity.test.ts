import { describe, expect, it } from "vitest";
import { AR, EN } from "../../src/stock/words";

const en: Record<string, string> = EN;
const ar: Record<string, string> = AR;
const holes = (s: string): string[] =>
  (s.match(/\{\w+\}/g) ?? []).sort();
/** Codes, numbers and proper names may read the same in both tongues. */
const keepsForm = (s: string): boolean =>
  !/[A-Za-z]{3,}/.test(s.replace(/\{\w+\}/g, "")) ||
  /^[^A-Za-z]*$/.test(s);

describe("stock words parity", () => {
  it("has the same keys in English and Arabic", () => {
    const e = Object.keys(en).sort();
    const a = Object.keys(ar).sort();
    expect(a.filter((k) => !(k in en))).toEqual([]);
    expect(e.filter((k) => !(k in ar))).toEqual([]);
  });
  it("keeps the same placeholders", () => {
    const bad = Object.keys(en).filter(
      (k) => holes(en[k]!).join() !== holes(ar[k] ?? "").join());
    expect(bad).toEqual([]);
  });
  it("never leaves English text in an Arabic value", () => {
    const same = Object.keys(en).filter(
      (k) => ar[k] === en[k] && !keepsForm(en[k]!) &&
        !/^[A-Z][A-Za-z ]{0,12}$/.test(en[k]!));
    expect(same).toEqual([]);
  });
  it("never says approved or approve", () => {
    const bad = Object.keys(en).filter((k) => /approv/i.test(en[k]!));
    expect(bad).toEqual([]);
  });
});
