import { describe, expect, it } from "vitest";
import { sniffImport } from "../src/import/sniff";
import { readXlsx } from "../src/import/xlsx";
import { buildXlsx, buildZip } from "./helpers/xlsx-builder";

function codeOf(fn: () => unknown): string {
  try {
    fn();
  } catch (e) {
    return (e as { code: string }).code;
  }
  throw new Error("did not throw");
}

const SHEET = "xl/worksheets/sheet1.xml";
const sheet = (cells: string) => `<worksheet><sheetData><row r="1">` +
  `${cells}</row></sheetData></worksheet>`;

describe("readXlsx", () => {
  it("xlsx_shared_inline_numbers", () => {
    const bytes = buildXlsx({ rows: [["Ali"]], extra: { [SHEET]: sheet(
      "<c r=\"A1\" t=\"s\"><v>0</v></c>" +
      "<c r=\"B1\" t=\"inlineStr\"><is><t>Inline</t></is></c>" +
      "<c r=\"C1\"><v>4000.5</v></c>") } });
    expect(readXlsx(bytes).rows).toEqual([["Ali", "Inline", "4000.5"]]);
    expect(readXlsx(bytes).sheetName).toBe("Staff");
  });
  it("xlsx_dates", () => {
    const d = buildXlsx({ rows: [[{ v: 45658, fmt: 14 },
      { v: 0.75, fmt: 20 }]] });
    expect(readXlsx(d).rows).toEqual([["2025-01-01", "18:00"]]);
    const d4 = buildXlsx({ rows: [[{ v: 0, fmt: 14 }]], date1904: true });
    expect(readXlsx(d4).rows).toEqual([["1904-01-01"]]);
  });
  it("xlsx_formula_cached", () => {
    const b = buildXlsx({ rows: [[{ f: "A1*2", v: "8" }]] });
    expect(readXlsx(b).rows).toEqual([["8"]]);
  });
  it("xlsx_gaps_by_reference", () => {
    const b = buildXlsx({ rows: [["x", "", "z"]] });
    expect(readXlsx(b).rows).toEqual([["x", "", "z"]]);
  });
  it("xlsx_doctype_refused", () => {
    const b = buildXlsx({ rows: [["x"]], extra: { [SHEET]:
      "<!DOCTYPE x [<!ENTITY a \"b\">]>" + sheet("") } });
    expect(codeOf(() => readXlsx(b))).toBe("IMPORT_PARSE_FAILED");
  });
  it("xlsx_bomb_refused", () => {
    const zeros = new Uint8Array(60 * 1024 * 1024);
    const b = buildZip({ "xl/workbook.xml": new TextEncoder().encode(
      "<workbook/>"), [SHEET]: zeros });
    expect(codeOf(() => readXlsx(b))).toBe("IMPORT_FILE_TOO_COMPLEX");
  });
  it("a bomb that lies about its size is still refused", () => {
    const zeros = new Uint8Array(8 * 1024 * 1024);
    const b = buildZip({ "xl/workbook.xml": new TextEncoder().encode(
      "<workbook/>"), [SHEET]: zeros });
    // Rewrite the declared size in the central directory to 1 byte.
    const v = new DataView(b.buffer);
    for (let i = b.length - 22; i >= 0; i--) {
      if (v.getUint32(i, true) !== 0x02014b50) continue;
      v.setUint32(i + 24, 1, true);
    }
    expect(codeOf(() => readXlsx(b))).toBe("IMPORT_FILE_TOO_COMPLEX");
  });
  it("an encrypted entry is refused as encrypted", () => {
    const b = buildZip({ EncryptionInfo: new Uint8Array([1]) });
    expect(codeOf(() => readXlsx(b))).toBe("IMPORT_FILE_ENCRYPTED");
  });
});

describe("sniffImport", () => {
  it("sniff_legacy_office", () => {
    expect(codeOf(() => sniffImport(new Uint8Array([0xd0, 0xcf, 0x11,
      0xe0, 0, 0])))).toBe("IMPORT_FILE_TYPE");
    expect(codeOf(() => sniffImport(new Uint8Array([0x89, 0x50, 0x4e,
      0x47, 0x0d, 0x0a, 0x1a, 0x0a])))).toBe("IMPORT_FILE_TYPE");
  });
  it("text with a NUL is refused; xlsx and csv are recognised", () => {
    expect(codeOf(() => sniffImport(new Uint8Array([0x61, 0]))))
      .toBe("IMPORT_FILE_TYPE");
    expect(sniffImport(buildXlsx({ rows: [["a"]] }))).toBe("xlsx");
    expect(sniffImport(new TextEncoder().encode("a,b\n1,2"))).toBe("csv");
  });
});
