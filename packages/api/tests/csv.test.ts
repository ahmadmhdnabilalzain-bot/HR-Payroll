import { describe, expect, it } from "vitest";
import { toCsv, toCsvLines } from "../src/http/csv";

describe("toCsv", () => {
  it("csv_quotes_and_crlf", () => {
    expect(toCsv(null, ["a", "b"], [["x,y", "q\""], [null, "z"]]))
      .toBe("﻿a,b\r\n\"x,y\",\"q\"\"\"\r\n,z\r\n");
  });
  it("csv_guards_formula_cells", () => {
    const out = toCsv(null, ["c"], [["=HYPERLINK(1)"], ["+1"], ["@x"],
      ["-x"], ["-12.00"], ["\tx"]]);
    expect(out.split("\r\n").slice(1, 7)).toEqual(["'=HYPERLINK(1)",
      "'+1", "'@x", "'-x", "-12.00", "'\tx"]);
  });
  it("the statement is a first one-cell line", () => {
    expect(toCsv("Note, read me", ["a"], [])).toBe(
      "﻿\"Note, read me\"\r\na\r\n");
  });
  it("several statement lines", () => {
    expect(toCsvLines(["one", "two"], ["a"], [["1"]])).toBe(
      "﻿one\r\ntwo\r\na\r\n1\r\n");
  });
});
