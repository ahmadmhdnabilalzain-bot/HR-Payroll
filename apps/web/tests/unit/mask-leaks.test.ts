import { fils } from "@payroll/engine";
import { beforeAll, describe, expect, it } from "vitest";
import { csvOfSheets, sheetsFor } from "../../src/lib/exportData";
import { toXlsx } from "../../src/lib/xlsx";
import { ensureArabicFonts } from "../../src/pdf/engine/arabic/fonts";
import { buildPdfBytes } from "../../src/pdf/engine/layout";
import type { PdfDoc } from "../../src/pdf/types";
import { maskCsvColumns, maskMoney, MONEY_MASK } from "../../src/ui/mask";
import { findMoney } from "../../src/ui/moneyScan";
import { pdfText } from "../helpers/pdf-text";
import { unzip } from "../helpers/unzip";

beforeAll(async () => { await ensureArabicFonts(); });

const NB = " ";
const NNB = " ";

/** Shapes the old pattern let through (review item 11), plus its own. */
const LEAKS: readonly string[] = [
  "+2500", "**12000**", "5000 of 6000", "5000/6000", "8000:9000",
  "Salary 5000/2000", "bonus for 2000", "Salary 5000/2026",
  "Basic 52000 a month", "Raise to 5000", "Housing 850 monthly",
  "Gross 9500.5", "salary 52 000", `salary 52${NB}000`,
  `salary 52${NNB}000`, "٥٢٠٠٠", "Basic ٥٢٠٠٠ a month", "٥٢٬٠٠٠",
  "٩٥٠٠٫٥", "۵۲۰۰۰", "5000 AED", "٥٢٠٠٠ درهم", "AED ٥٢٠٠٠",
  "د.إ 5000", "Total 12,500", "AED 5", "−AED 1,180.64", "+908430.94",
  "-1,500.00", "5,000-6,000", "took 4,950.00 not 6,000.00",
  "Net 1,234.56", "(850)", "pay=850;", "Raise by 250.5.",
  // Review of the first fix: Arabic pay phrases (monthly, yearly, daily).
  "راتب 5000 شهرياً", "60000 سنوياً", "300 يومياً",
  // Figures glued to a label, a slash, a hash or a currency code.
  "Net:12,500.00", "Basic:52000", "5,000/6,000", "USD5,000.00",
  "pay/52000", "Salary#12,500",
  // Plain ranges.
  "8000-12000", "AED 5000-6000", "between 8000 and 12000",
  // A raise can read like a year: only "in", "during", "since", "until",
  // "year" and "for" date a year.
  "Raise to 2000", "raise by 2000", "from 2000 to 2500",
];

/** Plain non-pay text the mask must leave alone. */
const KEPT: readonly string[] = [
  "22.5 days, 27 Oct 2026, 31 people, 2.4%", "657.21 days",
  "RPT-2026-1027-001", "2026-10-27", "08:30:00", "E-0012", "INV-1050",
  "4.50 out of 5", "1.25x", "12 days", "October 27, 2026", "27 Oct 2026",
  "120 employees", "12.5%", "v2", "Q3", "2110 Salaries payable",
  "784199000000111", "No amounts here", "300 يوم", "5 سنوات", "12:30",
  "27/10/2026", "2026/10/27", "ending 3456", "\u2022\u2022\u2022\u2022 3456",
  "AE** **** **** **** ***0001", "784-****-*******-*", "12 of 250",
  "Federal Decree-Law 33 of 2021, Article 31", "Resolution 340/2026",
  "Choose days in 2026, the year of this balance.", "+971",
  "a fingerprint (SHA-256), so an edit shows",
  "\u0631\u0642\u0645 33 \u0644\u0633\u0646\u0629 2021",
];

describe("the text mask fails closed on every shape of an amount", () => {
  for (const t of LEAKS) {
    it(`masks ${JSON.stringify(t)}`, () => {
      const out = maskMoney(t);
      expect(out).toContain(MONEY_MASK);
      expect(out).not.toMatch(/[0-9٠-٩۰-۹]{3}/u);
      // And the end-to-end scan finds nothing left in it.
      expect(findMoney(out)).toEqual([]);
    });
  }

  for (const t of KEPT) {
    it(`leaves ${JSON.stringify(t)} alone`, () => {
      expect(maskMoney(t)).toBe(t);
    });
  }

  it("masks each figure in a sentence and keeps the words", () => {
    expect(maskMoney("Basic 52000, housing 850, leave 22.5 days"))
      .toBe(`Basic ${MONEY_MASK}, housing ${MONEY_MASK}, leave 22.5 days`);
  });
});

const staff = { hideAmounts: false, role: "hr" };
const hidden = { hideAmounts: true, role: "hr" };

/** A pay table whose money column holds text and numbers, not fils. */
const table = {
  columns: ["Person", "Basic", "Housing", "Days"],
  rows: [["Ada", 52000, "850", 30], ["Bo", "٥٢٠٠٠", "9500.5", 28],
    ["Cy", "52 000", { fils: fils(85000n) }, 26]],
  total: ["Total", "148 000", "10 000", 84],
  money: [1, 2],
} as const;

const doc = (): PdfDoc => ({ kind: "report", title: "Pay by person",
  subtitle: "Basic 52000", sections: [{ table: {
    columns: [...table.columns], rows: table.rows.map((r) => [...r]),
    total: [...table.total], money: [...table.money] } }],
});

/** The PDF writer refuses Arabic (src/pdf/arabic.ts), so its copy of the
 * table carries the same figure in Latin digits. */
const pdfDoc = (): PdfDoc => {
  const d = doc();
  d.sections[0]!.table!.rows[1]![1] = "52000";
  return d;
};

const everything = (sheets: ReturnType<typeof sheetsFor>): string =>
  csvOfSheets(sheets) + Object.values(unzip(toXlsx(sheets))).join("\n");

describe("a column marked money is masked by its place, in every file", () => {
  it("CSV and Excel hold none of the figures while hidden", () => {
    const out = everything(sheetsFor(doc(), hidden));
    for (const leak of ["52000", "850", "٥٢٠٠٠", "9500.5", "52 000",
      "148 000", "10 000"]) {
      expect(out, leak).not.toContain(leak);
    }
    expect(out).toContain(MONEY_MASK);
    // The days column is not pay: counts stay.
    expect(out).toContain("Ada");
    expect(out).toContain(",30");
    expect(out).toContain(",84");
  });

  it("the same sheets, shown, hold every figure", () => {
    const out = everything(sheetsFor(doc(), staff));
    for (const keep of ["52000", "850", "9500.5", "148 000"]) {
      expect(out, keep).toContain(keep);
    }
  });

  it("the PDF holds none of them while hidden, and a pay cell is the mask",
    () => {
      const text = pdfText(buildPdfBytes({ ...pdfDoc(), hideAmounts: true }))
        .join("\n");
      for (const leak of ["52000", "850", "9500.5", "52 000", "148 000"]) {
        expect(text, leak).not.toContain(leak);
      }
      expect(text).toContain(MONEY_MASK);
      expect(text).toContain("Ada");
      const shown = pdfText(buildPdfBytes(pdfDoc())).join("\n");
      expect(shown).toContain("9500.5");
    });

  it("blank cells stay blank, not the mask", () => {
    const sheet = { name: "T", header: ["A", "Pay"], rows: [["x", ""],
      ["y", "-"]], money: [1] };
    const out = csvOfSheets(sheetsFor([sheet], hidden));
    expect(out).not.toContain(MONEY_MASK);
  });
});

describe("a CSV with columns blanked reads quoted fields as one", () => {
  it("a quoted comma does not move the columns", () => {
    const csv = ["Name,\"Basic salary (AED)\",IBAN,Note",
      "\"Khan, Ada\",\"25,300.00\",AE070331234567890123456,ok",
      "Bo,\"1,000\",AE070331234567890123456,\"say \"\"hi\"\"\""].join("\n");
    const out = maskCsvColumns(csv, ["Basic salary (AED)", "IBAN"]);
    expect(out.split("\n")).toEqual([
      "Name,Basic salary (AED),IBAN,Note",
      "\"Khan, Ada\",masked,masked,ok",
      "Bo,masked,masked,\"say \"\"hi\"\"\""]);
  });

  it("keeps a file with CRLF and a trailing newline intact", () => {
    const out = maskCsvColumns("A,B\r\n1,2\r\n", ["B"]);
    expect(out.replace(/\n$/, "").split("\n")).toEqual(["A,B", "1,masked"]);
  });

  it("a header that is not there masks nothing", () => {
    expect(maskCsvColumns("A,B\n1,2", ["C"])).toBe("A,B\n1,2");
  });
});
