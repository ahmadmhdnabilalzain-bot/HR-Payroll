import { describe, expect, it } from "vitest";
import { guard, toCsv } from "../../src/lib/csv";

/** Security review 5: the browser writer matches the server writer. */
const BOM = String.fromCharCode(0xfeff);

describe("csv parity with the server writer", () => {
  it("quotes a semicolon and neutralises odd formula starts", () => {
    const rows = [["Cafe;=1+1"], [" =1+1"], ["＝1+1"], ["＋x"],
      ["－5"], ["＠SUM"], ["  @x"], ["plain text"]];
    expect(toCsv(rows)).toBe(`${BOM}"Cafe;=1+1"\r\n' =1+1\r\n` +
      "'＝1+1\r\n'＋x\r\n'－5\r\n'＠SUM\r\n" +
      "'  @x\r\nplain text\r\n");
  });

  it("guard covers leading spaces and full-width signs", () => {
    for (const x of [" =1", "   +1", "＝1", "＋x", "－x",
      "＠x", "\tx", "\rx"]) {
      expect(guard(x).startsWith("'")).toBe(true);
    }
    expect(guard("a =b")).toBe("a =b");
    expect(guard("plain text")).toBe("plain text");
  });
});
