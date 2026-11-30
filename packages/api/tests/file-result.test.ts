import { describe, expect, it } from "vitest";
import {
  checkMarks,
  parseResultList,
  resolveLines,
  tally,
} from "../src/payments/file-result";

const KNOWN = new Set([1, 2, 3]);
const FILE = [{ line: 1, fils: 100n }, { line: 2, fils: 250n },
  { line: 3, fils: 50n }];

describe("the institution's result for a file", () => {
  it("reads one row each; unnamed lines are paid", () => {
    const { marks, bad } = parseResultList(
      "2, returned, account closed\n3; PAID\n\n", KNOWN);
    expect(bad).toEqual([]);
    const { lines, needReason } = resolveLines(FILE, marks);
    expect(needReason).toEqual([]);
    expect(lines.map((l) => l.state)).toEqual(["paid", "returned", "paid"]);
    expect(lines[1]!.reason).toBe("account closed");
    expect(tally(lines)).toEqual({ paidCount: 2, returnedCount: 1,
      paid: 150n, returned: 250n });
  });

  it("reports a bad row by its number and never guesses", () => {
    const r = parseResultList(
      "1, paid\n9, returned, x\n2, maybe\n1, returned, twice\nabc", KNOWN);
    expect(r.marks).toEqual([{ line: 1, state: "paid" }]);
    expect(r.bad).toEqual([2, 3, 4, 5]);
  });

  it("a returned line needs the institution's reason", () => {
    const { marks } = parseResultList("3, returned", KNOWN);
    expect(resolveLines(FILE, marks).needReason).toEqual([3]);
  });

  it("typed marks are checked the same way", () => {
    expect(checkMarks([{ line: 1, state: "paid" },
      { line: 1, state: "returned", reason: "x" },
      { line: 7, state: "paid" }], KNOWN).bad).toEqual([2, 3]);
  });

  it("every line is paid when nothing is marked", () => {
    const { lines } = resolveLines(FILE, []);
    expect(tally(lines).paid).toBe(400n);
    expect(tally(lines).returnedCount).toBe(0);
  });
});
