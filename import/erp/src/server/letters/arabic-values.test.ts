import { describe, expect, it } from "vitest";
import {
  arabicCourtesyTitle,
  arabicLongDate,
  arabicNationality,
  arabicServiceLength,
  forArabicText,
  isolatedInArabic,
} from "./arabic-values";

describe("arabicLongDate", () => {
  it("writes the Gregorian date with the Gulf month names and Western digits", () => {
    expect(arabicLongDate(new Date("2026-11-15T08:00:00Z"))).toBe("15 نوفمبر 2026");
    expect(arabicLongDate(new Date("2021-03-01T00:00:00Z"))).toBe("1 مارس 2021");
    expect(arabicLongDate(new Date("2025-08-09T00:00:00Z"))).toBe("9 أغسطس 2025");
  });
  it("uses the UAE calendar day", () => {
    expect(arabicLongDate(new Date("2026-12-31T21:30:00Z"))).toBe("1 يناير 2027");
  });
});

describe("arabicServiceLength", () => {
  const from = (iso: string) => new Date(`${iso}T00:00:00Z`);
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
    expect(arabicServiceLength(from(start), from(end))).toBe(words);
  });
});

describe("titles and nationalities", () => {
  it("gives the courtesy title by gender, blank when unknown", () => {
    expect(arabicCourtesyTitle("M")).toBe("السيد");
    expect(arabicCourtesyTitle("F")).toBe("السيدة");
    expect(arabicCourtesyTitle(null)).toBe("");
  });
  it("writes a nationality as it reads after الجنسية, and never guesses one it does not know", () => {
    expect(arabicNationality("Indian")).toBe("الهندية");
    expect(arabicNationality(" sri lankan ")).toBe("السريلانكية");
    expect(arabicNationality("Martian")).toBe("Martian");
    expect(arabicNationality(null)).toBe("");
  });
});

describe("forArabicText", () => {
  const LRI = "⁦";
  const PDI = "⁩";
  it("isolates values with no Arabic letters so their parts keep their order", () => {
    const out = forArabicText({ iban: "AE07 0331 2345", name: "أحمد خان", empty: "", gross: "9,500.00" });
    expect(out.iban).toBe(`${LRI}AE07 0331 2345${PDI}`);
    expect(out.gross).toBe(`${LRI}9,500.00${PDI}`);
    expect(out.name).toBe("أحمد خان");
    expect(out.empty).toBe("");
  });
  it("isolates line by line", () => {
    expect(forArabicText({ to: "The Manager\nبنك الإمارات" }).to).toBe(`${LRI}The Manager${PDI}\nبنك الإمارات`);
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
