import { describe, expect, it } from "vitest";
import { isIsoDate, suggestDate } from "../../src/autofix/date";
import { cleanIban, groupIban, suggestIban } from "../../src/autofix/iban";

describe("IBAN fix chips", () => {
  const good = "AE070331234567890123456";

  it("cleans separators and case", () => {
    expect(cleanIban("ae07-0331 2345.6789 0123 456")).toBe(good);
    expect(groupIban(good)).toBe("AE07 0331 2345 6789 0123 456");
  });

  it("formatting the check already ignores needs no chip", () => {
    const f = suggestIban("ae07 0331 2345 6789 0123 456 ")!;
    expect(f).toBeNull();
    const g = suggestIban(`AE07-0331-2345-6789-0123-45 6`);
    expect(g).toBeNull();
  });

  it("adds a missing country code to 21 digits", () => {
    const f = suggestIban("07 0331 2345 6789 0123 456")!;
    expect(f.text).toBe("AE07 0331 2345 6789 0123 456");
    expect(f.label).toBe("Fix to AE07 0331 2345 6789 0123 456");
    expect(f.why).toMatch(/AE country code/);
  });

  it("reads the letter O as zero, in the digits only", () => {
    const f = suggestIban("AE07 O331 2345 6789 0123 456")!;
    expect(f.text).toBe("AE07 0331 2345 6789 0123 456");
    expect(f.why).toMatch(/letter O as zero/);
  });

  it("never guesses a digit: wrong length gets no chip", () => {
    expect(suggestIban("AE07 0331 2345 6789 0123 45")).toBeNull();
    expect(suggestIban("AE07 0331 2345 6789 0123 4567")).toBeNull();
    expect(suggestIban("GB82 WEST 1234 5698 7654 32")).toBeNull();
    expect(suggestIban("")).toBeNull();
  });

  it("offers nothing for an IBAN that already fits", () => {
    expect(suggestIban(good)).toBeNull();
  });

  it("says every change it made", () => {
    const f = suggestIban("ae07-o331-2345-6789-0123-456")!;
    expect(f.text).toBe("AE07 0331 2345 6789 0123 456");
    expect(f.why).toBe("Removed separators, used capitals, read the " +
      "letter O as zero.");
  });
});

describe("date fix chips", () => {
  const to = (s: string) => suggestDate(s)?.text ?? null;

  it("reads day first, as in the UAE", () => {
    expect(to("27/10/2026")).toBe("2026-10-27");
    expect(to("27-10-2026")).toBe("2026-10-27");
    expect(to("27.10.2026")).toBe("2026-10-27");
    expect(to("03/04/2026")).toBe("2026-04-03");
    expect(suggestDate("03/04/2026")!.why).toMatch(/day first/);
  });

  it("reads month first only when the day cannot be the first number", () => {
    expect(to("10/27/2026")).toBe("2026-10-27");
    expect(suggestDate("10/27/2026")!.why).toMatch(/month, day, year/);
  });

  it("reads year first and month names", () => {
    expect(to("2026/10/27")).toBe("2026-10-27");
    expect(to("27 Oct 2026")).toBe("2026-10-27");
    expect(to("27 October 2026")).toBe("2026-10-27");
    expect(to("October 27, 2026")).toBe("2026-10-27");
    expect(to("1 Nov 26")).toBeNull();
  });

  it("two-digit years", () => {
    expect(to("01/11/26")).toBe("2026-11-01");
  });

  it("refuses what is no date, and what is already in order", () => {
    expect(to("31/02/2026")).toBeNull();
    expect(to("next friday")).toBeNull();
    expect(to("2026-11-01")).toBeNull();
    expect(to("")).toBeNull();
    expect(to("45/45/2026")).toBeNull();
  });

  it("isIsoDate checks the calendar", () => {
    expect(isIsoDate("2026-02-28")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("2024-02-29")).toBe(true);
    expect(isIsoDate("2026-2-3")).toBe(false);
  });
});
