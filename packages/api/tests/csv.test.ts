import { describe, expect, it } from "vitest";
import { toCsv } from "../src/http/csv";

const BOM = "﻿";

describe("toCsv", () => {
  it("csv_neutralises_formulas (Review Focus 4)", () => {
    const out = toCsv(null, ["a"], [["=1+1"], ["+971"], ["-5x"],
      ["@SUM(A1)"], ["\tx"], ["\rx"], ["safe"]]);
    expect(out).toBe(`${BOM}a\r\n'=1+1\r\n'+971\r\n'-5x\r\n'@SUM(A1)\r\n` +
      `'\tx\r\n"'\rx"\r\nsafe\r\n`);
  });
  it("a real negative amount stays a number; text and formulas do not",
    () => {
      const out = toCsv(null, ["h"], [["-5"], ["-1234.50"], ["-0.01"],
        ["-1,234,567.89"], ["+5"], ["-"], ["-1+1"], ["-1,23"], ["-5 "],
        ["- 5"], ["-1e5"], ["-A1"], ["-1234.50.1"], ["=-5"]]);
      expect(out).toBe(`${BOM}h\r\n-5\r\n-1234.50\r\n-0.01\r\n` +
        `"-1,234,567.89"\r\n'+5\r\n'-\r\n'-1+1\r\n"'-1,23"\r\n'-5 \r\n` +
        `'- 5\r\n'-1e5\r\n'-A1\r\n'-1234.50.1\r\n'=-5\r\n`);
    });
  it("csv_quotes", () => {
    const out = toCsv("Statement, with comma", ["x", "y"],
      [["a,b", 'say "hi"'], ["line\nbreak", "plain"]]);
    expect(out.startsWith(`${BOM}"Statement, with comma"\r\n`)).toBe(true);
    expect(out).toContain('"a,b","say ""hi"""\r\n');
    expect(out).toContain('"line\nbreak",plain\r\n');
    expect(out.endsWith("\r\n")).toBe(true);
    expect(toCsv("Plain", ["h"], []).split("\r\n")[0]).toBe(`${BOM}"Plain"`);
  });
  it("csv_arabic", () => {
    const out = toCsv(null, ["name"], [["مطعم"]]);
    expect(out).toBe(`${BOM}name\r\nمطعم\r\n`);
  });
  it("a formula hidden behind a quote-worthy character is still text",
    () => {
      expect(toCsv(null, ["h"], [['=HYPERLINK("http://x","y")']]))
        .toBe(`${BOM}h\r\n"'=HYPERLINK(""http://x"",""y"")"\r\n`);
    });
  it("semicolon, leading-space and full-width formulas are neutralised",
    () => {
      const out = toCsv(null, ["h"], [["Cafe;=1+1"], [" =1+1"],
        ["\uff1d1+1"], ["\uff0bx"], ["\uff0d5"], ["\uff20SUM"],
        ["  @x"], ["plain text"]]);
      expect(out).toBe(`${BOM}h\r\n"Cafe;=1+1"\r\n' =1+1\r\n` +
        "'\uff1d1+1\r\n'\uff0bx\r\n'\uff0d5\r\n'\uff20SUM\r\n" +
        "'  @x\r\nplain text\r\n");
    });
});
