// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a native
// speaker.
import { describe, expect, it } from "vitest";
import {
  arabicAmountInWords,
  arabicCountedNoun,
  arabicWholeNumber,
  arabicWordsPackOn,
  currencyWords,
  englishAmountInWords,
} from "../src/arabicwords/index";
import { fils } from "../src/money";

const pack = arabicWordsPackOn("2026-11-30");
const AED = currencyWords(pack, "AED");

/** Each expected string was written by hand from the grammar rules. */
const DIRHAMS: Array<[bigint, string]> = [
  [0n, "صفر درهم"],
  [1n, "درهم واحد"],
  [2n, "درهمان"],
  [3n, "ثلاثة دراهم"],
  [8n, "ثمانية دراهم"],
  [10n, "عشرة دراهم"],
  [11n, "أحد عشر درهماً"],
  [12n, "اثنا عشر درهماً"],
  [13n, "ثلاثة عشر درهماً"],
  [19n, "تسعة عشر درهماً"],
  [20n, "عشرون درهماً"],
  [21n, "واحد وعشرون درهماً"],
  [22n, "اثنان وعشرون درهماً"],
  [35n, "خمسة وثلاثون درهماً"],
  [99n, "تسعة وتسعون درهماً"],
  [100n, "مئة درهم"],
  [101n, "مئة درهم ودرهم واحد"],
  [102n, "مئة درهم ودرهمان"],
  [103n, "مئة وثلاثة دراهم"],
  [110n, "مئة وعشرة دراهم"],
  [111n, "مئة وأحد عشر درهماً"],
  [125n, "مئة وخمسة وعشرون درهماً"],
  [200n, "مئتا درهم"],
  [201n, "مئتا درهم ودرهم واحد"],
  [250n, "مئتان وخمسون درهماً"],
  [300n, "ثلاثمئة درهم"],
  [999n, "تسعمئة وتسعة وتسعون درهماً"],
  [1000n, "ألف درهم"],
  [1001n, "ألف درهم ودرهم واحد"],
  [1002n, "ألف درهم ودرهمان"],
  [1005n, "ألف وخمسة دراهم"],
  [1100n, "ألف ومئة درهم"],
  [1200n, "ألف ومئتا درهم"],
  [2000n, "ألفا درهم"],
  [2002n, "ألفا درهم ودرهمان"],
  [2500n, "ألفان وخمسمئة درهم"],
  [3000n, "ثلاثة آلاف درهم"],
  [9500n, "تسعة آلاف وخمسمئة درهم"],
  [10000n, "عشرة آلاف درهم"],
  [11000n, "أحد عشر ألف درهم"],
  [11500n, "أحد عشر ألفاً وخمسمئة درهم"],
  [12345n, "اثنا عشر ألفاً وثلاثمئة وخمسة وأربعون درهماً"],
  [20000n, "عشرون ألف درهم"],
  [25000n, "خمسة وعشرون ألف درهم"],
  [100000n, "مئة ألف درهم"],
  [101000n, "مئة ألف وألف درهم"],
  [102000n, "مئة ألف وألفا درهم"],
  [110000n, "مئة وعشرة آلاف درهم"],
  [111000n, "مئة وأحد عشر ألف درهم"],
  [200000n, "مئتا ألف درهم"],
  [250000n, "مئتان وخمسون ألف درهم"],
  [999999n, "تسعمئة وتسعة وتسعون ألفاً وتسعمئة وتسعة وتسعون درهماً"],
  [1000000n, "مليون درهم"],
  [1000001n, "مليون درهم ودرهم واحد"],
  [1001000n, "مليون وألف درهم"],
  [1250000n, "مليون ومئتان وخمسون ألف درهم"],
  [2000000n, "مليونا درهم"],
  [2500000n, "مليونان وخمسمئة ألف درهم"],
  [3000000n, "ثلاثة ملايين درهم"],
  [11000000n, "أحد عشر مليون درهم"],
  [15300000n, "خمسة عشر مليوناً وثلاثمئة ألف درهم"],
  [100000000n, "مئة مليون درهم"],
  [999999999n, "تسعمئة وتسعة وتسعون مليوناً " +
    "وتسعمئة وتسعة وتسعون ألفاً وتسعمئة وتسعة وتسعون درهماً"],
];

describe("arabicCountedNoun for dirhams", () => {
  it.each(DIRHAMS)("%d", (n, words) => {
    expect(arabicCountedNoun(n, AED.major, pack)).toBe(words);
  });

  it("refuses numbers it cannot write correctly", () => {
    expect(() => arabicCountedNoun(1_000_000_000n, AED.major, pack))
      .toThrowError(expect.objectContaining({ code: "NUMBER_OUT_OF_RANGE" }));
    expect(() => arabicCountedNoun(-1n, AED.major, pack))
      .toThrowError(expect.objectContaining({ code: "NUMBER_OUT_OF_RANGE" }));
  });
});

describe("arabicCountedNoun for fils", () => {
  it.each([
    [1n, "فلس واحد"],
    [2n, "فلسان"],
    [5n, "خمسة فلوس"],
    [10n, "عشرة فلوس"],
    [11n, "أحد عشر فلساً"],
    [25n, "خمسة وعشرون فلساً"],
    [50n, "خمسون فلساً"],
    [99n, "تسعة وتسعون فلساً"],
  ] as Array<[bigint, string]>)("%d", (n, words) => {
    expect(arabicCountedNoun(n, AED.minor, pack)).toBe(words);
  });
});

describe("arabicWholeNumber", () => {
  it.each([
    [0n, "صفر"],
    [1n, "واحد"],
    [2n, "اثنان"],
    [15n, "خمسة عشر"],
    [125n, "مئة وخمسة وعشرون"],
    [200n, "مئتان"],
    [1001n, "ألف وواحد"],
    [2000n, "ألفان"],
    [11000n, "أحد عشر ألفاً"],
    [2000000n, "مليونان"],
  ] as Array<[bigint, string]>)("%d", (n, words) => {
    expect(arabicWholeNumber(n, pack)).toBe(words);
  });
});

describe("feminine numerals", () => {
  it.each([
    [1n, "واحدة"],
    [2n, "اثنتان"],
    [3n, "ثلاث"],
    [8n, "ثماني"],
    [10n, "عشر"],
    [11n, "إحدى عشرة"],
    [13n, "ثلاث عشرة"],
    [25n, "خمس وعشرون"],
    [103n, "مئة وثلاث"],
  ] as Array<[bigint, string]>)("%d", (n, words) => {
    expect(arabicWholeNumber(n, pack, "f")).toBe(words);
  });

  it("agrees with a feminine counted noun and keeps scale nouns", () => {
    const noun = { singular: "ليرة", dual: "ليرتان", dualConstruct: "ليرتا",
      plural: "ليرات", accusative: "ليرةً", gender: "f" as const };
    expect(arabicCountedNoun(1n, noun, pack)).toBe("ليرة واحدة");
    expect(arabicCountedNoun(3n, noun, pack)).toBe("ثلاث ليرات");
    expect(arabicCountedNoun(13n, noun, pack)).toBe("ثلاث عشرة ليرةً");
    expect(arabicCountedNoun(3000n, noun, pack)).toBe("ثلاثة آلاف ليرة");
    expect(arabicCountedNoun(3003n, noun, pack))
      .toBe("ثلاثة آلاف وثلاث ليرات");
  });
});

describe("arabicAmountInWords", () => {
  const w = (f: bigint) => arabicAmountInWords(fils(f), { pack });
  it.each([
    [0n, "صفر درهم"],
    [950000n, "تسعة آلاف وخمسمئة درهم"],
    [950050n, "تسعة آلاف وخمسمئة درهم وخمسون فلساً"],
    [1234575n, "اثنا عشر ألفاً وثلاثمئة وخمسة وأربعون درهماً " +
      "وخمسة وسبعون فلساً"],
    [101n, "درهم واحد وفلس واحد"],
    [202n, "درهمان وفلسان"],
    [10005n, "مئة درهم وخمسة فلوس"],
    [50n, "خمسون فلساً"],
    [1n, "فلس واحد"],
    [100000011n, "مليون درهم وأحد عشر فلساً"],
    [-25000n, "مئتان وخمسون درهماً"],
  ] as Array<[bigint, string]>)("%d fils", (f, words) => {
    expect(w(f)).toBe(words);
  });

  it("is exact: 99.99 and 100.00 differ and nothing rounds", () => {
    expect(w(9999n)).toBe(
      "تسعة وتسعون درهماً وتسعة وتسعون فلساً");
    expect(w(10000n)).toBe("مئة درهم");
  });

  it("refuses an amount above the limit and an unknown currency", () => {
    expect(() => w(100_000_000_000n)).toThrowError(
      expect.objectContaining({ code: "NUMBER_OUT_OF_RANGE" }));
    expect(() => arabicAmountInWords(fils(100n), { pack, currency: "XXX" }))
      .toThrowError(expect.objectContaining({ code: "UNKNOWN_CURRENCY" }));
  });
});

describe("englishAmountInWords", () => {
  const w = (f: bigint) => englishAmountInWords(fils(f), { pack });
  it.each([
    [0n, "Zero dirhams"],
    [100n, "One dirham"],
    [950050n, "Nine thousand five hundred dirhams and fifty fils"],
    [1234575n,
      "Twelve thousand three hundred and forty-five dirhams and " +
      "seventy-five fils"],
    [100100n, "One thousand and one dirhams"],
    [5n, "Five fils"],
    [101n, "One dirham and one fils"],
    [100000000n, "One million dirhams"],
    [100100100n, "One million one thousand and one dirhams"],
  ] as Array<[bigint, string]>)("%d fils", (f, words) => {
    expect(w(f)).toBe(words);
  });
});
