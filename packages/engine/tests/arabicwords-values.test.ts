// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a native
// speaker.
import { describe, expect, it } from "vitest";
import {
  ARABIC_WORDS_PACKS,
  arabicCourtesyTitle,
  arabicLongDate,
  arabicNationality,
  arabicServiceLength,
  arabicWordsPackOn,
  forArabicText,
  isolatedInArabic,
  wholeMonthsBetween,
} from "../src/arabicwords/index";
import { requireParam } from "../src/rules/select";

const pack = arabicWordsPackOn("2026-11-30");

describe("arabicLongDate", () => {
  it("writes the Gregorian date with the Gulf month names", () => {
    expect(arabicLongDate("2026-11-15", pack)).toBe("15 نوفمبر 2026");
    expect(arabicLongDate("2021-03-01", pack)).toBe("1 مارس 2021");
    expect(arabicLongDate("2025-08-09", pack)).toBe("9 أغسطس 2025");
    expect(arabicLongDate("2027-01-01", pack)).toBe("1 يناير 2027");
  });
  it("refuses a date that is not real", () => {
    expect(() => arabicLongDate("2026-02-30", pack)).toThrowError(
      expect.objectContaining({ code: "INVALID_DATE" }));
  });
});

describe("arabicServiceLength", () => {
  it.each([
    ["2021-03-01", "2026-11-15", "5 سنوات و8 أشهر"],
    ["2025-11-15", "2026-11-15", "سنة واحدة"],
    ["2024-11-15", "2026-11-15", "سنتان"],
    ["2026-09-10", "2026-11-15", "شهران"],
    ["2026-10-10", "2026-11-15", "شهر واحد"],
    ["2025-11-20", "2026-11-15", "11 شهراً"],
    ["2015-01-01", "2026-04-01", "11 سنة و3 أشهر"],
    ["2016-01-01", "2026-01-01", "10 سنوات"],
    ["2026-11-01", "2026-11-15", "أقل من شهر"],
  ])("%s to %s", (start, end, words) => {
    expect(arabicServiceLength(start, end, pack)).toBe(words);
  });
  it("counts whole months and never goes below zero", () => {
    expect(wholeMonthsBetween("2021-03-01", "2026-11-15")).toBe(68);
    expect(wholeMonthsBetween("2026-11-15", "2021-03-01")).toBe(0);
  });
});

describe("titles and nationalities", () => {
  it("gives the courtesy title by gender, blank when unknown", () => {
    expect(arabicCourtesyTitle("M", pack)).toBe("السيد");
    expect(arabicCourtesyTitle("F", pack)).toBe("السيدة");
    expect(arabicCourtesyTitle(null, pack)).toBe("");
  });
  it("writes a nationality and never guesses an unknown one", () => {
    expect(arabicNationality("Indian", pack)).toBe("الهندية");
    expect(arabicNationality(" sri lankan ", pack)).toBe("السريلانكية");
    expect(arabicNationality("Martian", pack)).toBe("Martian");
    expect(arabicNationality(null, pack)).toBe("");
  });
});

describe("forArabicText", () => {
  const LRI = "⁦";
  const PDI = "⁩";
  it("isolates values with no Arabic letters", () => {
    const out = forArabicText({ iban: "AE07 0331 2345", name: "أحمد خان",
      empty: "", gross: "9,500.00" });
    expect(out.iban).toBe(`${LRI}AE07 0331 2345${PDI}`);
    expect(out.gross).toBe(`${LRI}9,500.00${PDI}`);
    expect(out.name).toBe("أحمد خان");
    expect(out.empty).toBe("");
  });
  it("isolates line by line", () => {
    expect(forArabicText({ to: "The Manager\nشركة الاختبار" }).to)
      .toBe(`${LRI}The Manager${PDI}\nشركة الاختبار`);
  });
});

describe("isolatedInArabic", () => {
  it("keeps a Latin job title together inside an Arabic sentence", () => {
    expect(isolatedInArabic("Storekeeper")).toBe("⁨Storekeeper⁩");
  });
  it("leaves Arabic text and blanks as they are", () => {
    expect(isolatedInArabic(" أمين مخزن ")).toBe("أمين مخزن");
    expect(isolatedInArabic("")).toBe("");
  });
});

describe("the words rule pack", () => {
  it("marks every word as convention with a source, none as law", () => {
    for (const [key, p] of Object.entries(ARABIC_WORDS_PACKS[0]!.params)) {
      expect(p.status, key).toBe("convention");
      expect(p.source, key).not.toBeNull();
      expect(p.value, key).not.toBeNull();
    }
  });
  it("refuses a date before the pack starts", () => {
    expect(() => arabicWordsPackOn("2025-12-31")).toThrowError(
      expect.objectContaining({ code: "NO_PACK_FOR_DATE" }));
  });
  it("lets a caller override the number limit explicitly", () => {
    const r = requireParam(pack, "maxWholeNumber", { maxWholeNumber: 999 });
    expect(r.value).toBe(999);
    expect(r.overridden).toBe(true);
  });
});
