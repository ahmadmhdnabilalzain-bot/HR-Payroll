import { describe, expect, it } from "vitest";
import {
  decodeBytes, detectDelimiter, parseCsv, safeCell, toCsv, unsafeCell,
} from "../src/importer";
import { EngineError } from "../src/errors";

const BOM = String.fromCharCode(0xfeff);

function thrown(fn: () => unknown): EngineError {
  try {
    fn();
  } catch (e) {
    if (e instanceof EngineError) return e;
    throw e;
  }
  throw new Error("did not throw");
}

describe("decodeBytes", () => {
  it("reads UTF-8 and drops the byte-order mark", () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf,
      ...new TextEncoder().encode("code,name\nC1,شركة")]);
    expect(decodeBytes(bytes)).toEqual(
      { text: "code,name\nC1,شركة", encoding: "utf-8" });
  });

  it("falls back to Windows-1256 for Arabic files that are not UTF-8", () => {
    const bytes = new Uint8Array(
      [0x63, 0x2c, 0xc7, 0xe1, 0xd3, 0xe1, 0xc7, 0xe3]);
    expect(decodeBytes(bytes)).toEqual(
      { text: "c,السلام", encoding: "windows-1256" });
  });

  it("honours a UTF-16 byte-order mark (Excel Unicode text)", () => {
    const text = "a\tb";
    const body = new Uint8Array(text.length * 2);
    [...text].forEach((ch, i) => { body[i * 2] = ch.charCodeAt(0); });
    expect(decodeBytes(new Uint8Array([0xff, 0xfe, ...body]))).toEqual(
      { text, encoding: "utf-16le" });
  });
});

describe("detectDelimiter", () => {
  it("finds comma, semicolon and tab", () => {
    expect(detectDelimiter("a,b,c\n1,2,3")).toBe(",");
    expect(detectDelimiter("a;b;c\n1;2;3")).toBe(";");
    expect(detectDelimiter("a\tb\tc\n1\t2\t3")).toBe("\t");
  });

  it("ignores separators inside quotes", () => {
    expect(detectDelimiter('"Name, full";"Code"\n')).toBe(";");
  });

  it("prefers tab for spreadsheet pastes that also contain commas", () => {
    expect(detectDelimiter("Name\tAmount, AED\n")).toBe("\t");
  });

  it("defaults to comma for a single column", () => {
    expect(detectDelimiter("code\nA")).toBe(",");
  });
});

describe("parseCsv", () => {
  it("splits simple rows and handles Windows line ends", () => {
    expect(parseCsv("a,b\r\n1,2\r\n")).toEqual([["a", "b"], ["1", "2"]]);
  });

  it("keeps separators, doubled quotes and line breaks in quotes", () => {
    const text =
      'code,address,note\nC1,"Plot 5, Zone 2","He said ""yes""\nthen left"\n';
    expect(parseCsv(text)).toEqual([["code", "address", "note"],
      ["C1", "Plot 5, Zone 2", 'He said "yes"\nthen left']]);
  });

  it("drops blank rows but keeps empty cells", () => {
    expect(parseCsv("a,b\n\n1,\n,,\n")).toEqual([["a", "b"], ["1", ""]]);
  });

  it("strips a byte-order mark from pasted text", () => {
    expect(parseCsv(`${BOM}a;b\n1;2`, ";")).toEqual(
      [["a", "b"], ["1", "2"]]);
  });

  it("reads a last row without a line end", () => {
    expect(parseCsv("a\tb\n1\t2", "\t")).toEqual([["a", "b"], ["1", "2"]]);
  });
});

describe("formula-safe output", () => {
  it("prefixes cells that a spreadsheet would run as formulas", () => {
    expect(safeCell("=SUM(A1:A9)")).toBe("'=SUM(A1:A9)");
    expect(safeCell("+971 50 123")).toBe("+971 50 123");
    expect(safeCell("+971 50 123|cmd")).toBe("'+971 50 123|cmd");
    expect(safeCell("@cmd")).toBe("'@cmd");
    expect(safeCell("-2+3")).toBe("'-2+3");
  });

  it("leaves plain numbers, including negatives, alone", () => {
    expect(safeCell("-150.25")).toBe("-150.25");
    expect(safeCell("1200")).toBe("1200");
  });

  it("round-trips through unsafeCell", () => {
    for (const v of ["=1+1", "+971 4 123", "@x", "normal", "'quoted text"]) {
      expect(unsafeCell(safeCell(v))).toBe(v);
    }
  });

  it("writes CSV with a byte-order mark, quoting and CRLF", () => {
    expect(toCsv([["a", "b,c"], ['say "hi"', "=X"]])).toBe(
      `${BOM}a,"b,c"\r\n"say ""hi""",'=X\r\n`);
  });

  it("parses its own output back to the same cells", () => {
    const rows = [["code", "name"], ["C1", 'Al "Noor", LLC\nDoha']];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
});

describe("parseCsv with a quote that is never closed", () => {
  it("reports the line where the unclosed quote started", () => {
    const text = 'code,name\r\nA1,"Unclosed name\r\nA2,Second\r\nA3,Third\r\n';
    const e = thrown(() => parseCsv(text, ","));
    expect(e.code).toBe("IMPORT_CSV_UNCLOSED_QUOTE");
    expect(e.detail["line"]).toBe("2");
  });

  it("counts a bare line feed and a quote on a later line", () => {
    const e = thrown(() => parseCsv('a,b\n1,2\n3,"x\n4,5\n'));
    expect(e.detail["line"]).toBe("3");
  });

  it("still reads a quoted field closed at the end of the file", () => {
    expect(parseCsv('a,b\n1,"line one\nline ""two"""')).toEqual(
      [["a", "b"], ["1", 'line one\nline "two"']]);
  });

  it("does not treat a quote inside an unquoted value as a start", () => {
    expect(parseCsv('a,b\n1,5" pipe\n')).toEqual(
      [["a", "b"], ["1", '5" pipe']]);
  });
});

describe("parseCsv with a stray quote a later quote would close", () => {
  it("refuses a quote closed by the quote of a later row", () => {
    const text = 'code,name\r\nA1,"Unclosed\r\nA2,Second\r\n' +
      'A3,"Third, Ltd"\r\nA4,Fourth\r\n';
    const e = thrown(() => parseCsv(text, ","));
    expect(e.code).toBe("IMPORT_CSV_UNCLOSED_QUOTE");
    expect(e.detail["line"]).toBe("2");
  });

  it("accepts spaces after a closing quote, and a quote at the end", () => {
    expect(parseCsv('a,b\n"x" ,"y"  \n"z","w"', ",")).toEqual(
      [["a", "b"], ["x ", "y  "], ["z", "w"]]);
  });

  it("refuses text glued to a closing quote", () => {
    const e = thrown(() => parseCsv('a,b\n1,"Name" Ltd\n', ","));
    expect(e.detail["line"]).toBe("2");
  });
});
