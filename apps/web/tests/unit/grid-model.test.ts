import { describe, expect, it } from "vitest";
import {
  apply,
  bounds,
  cellKey,
  clamp,
  clearRange,
  copyRange,
  EMPTY,
  fillDown,
  inRange,
  pasteAt,
  pendingCount,
  redo,
  single,
  splitKey,
  textOf,
  undo,
  type Layout,
} from "../../src/grid/model";
import { parseTsv, toTsv } from "../../src/grid/tsv";

const saved: Record<string, string> = { "a:n": "Amal", "a:d": "Sales",
  "b:n": "Bilal", "b:d": "Ops", "c:n": "Chen", "c:d": "Ops" };
const savedText = (r: string, c: string): string => saved[`${r}:${c}`]!;

/** Name is read only; department is editable except on row c. */
const layout = (h = EMPTY): Layout => ({
  rowIds: ["a", "b", "c"], colKeys: ["n", "d"],
  text: (i, j) => textOf(h, ["a", "b", "c"][i]!, ["n", "d"][j]!,
    savedText(["a", "b", "c"][i]!, ["n", "d"][j]!)),
  editable: (i, j) => j === 1 && i !== 2,
});

describe("tsv", () => {
  it("parses rows and cells, one trailing newline ignored", () => {
    expect(parseTsv("a\tb\nc\td\n")).toEqual([["a", "b"], ["c", "d"]]);
    expect(parseTsv("a\tb\r\nc\td")).toEqual([["a", "b"], ["c", "d"]]);
    expect(parseTsv("")).toEqual([]);
    expect(parseTsv("x")).toEqual([["x"]]);
  });
  it("keeps empty cells", () => {
    expect(parseTsv("a\t\tb")).toEqual([["a", "", "b"]]);
    expect(parseTsv("\tb")).toEqual([["", "b"]]);
  });
  it("round trips quotes, tabs and line breaks inside a cell", () => {
    const rows = [["say \"hi\"", "two\nlines", "tab\there"], ["", "z", "y"]];
    expect(parseTsv(toTsv(rows))).toEqual(rows);
  });
});

describe("edits and the undo stack", () => {
  it("counts a change only while it differs from what is saved", () => {
    let h = apply(EMPTY, [{ rowId: "a", colKey: "d", text: "Ops" }],
      savedText);
    expect(pendingCount(h)).toBe(1);
    h = apply(h, [{ rowId: "a", colKey: "d", text: "Sales" }], savedText);
    expect(pendingCount(h)).toBe(0);
  });

  it("makes no undo step for a no-op", () => {
    const h = apply(EMPTY, [{ rowId: "a", colKey: "d", text: "Sales" }],
      savedText);
    expect(h).toBe(EMPTY);
  });

  it("undoes and redoes whole steps, and a new edit clears redo", () => {
    let h = apply(EMPTY, [{ rowId: "a", colKey: "d", text: "X" },
      { rowId: "b", colKey: "d", text: "Y" }], savedText);
    h = apply(h, [{ rowId: "a", colKey: "d", text: "Z" }], savedText);
    expect(h.edits[cellKey("a", "d")]).toBe("Z");
    h = undo(h);
    expect(h.edits[cellKey("a", "d")]).toBe("X");
    h = undo(h);
    expect(pendingCount(h)).toBe(0);
    expect(undo(h)).toBe(h);
    h = redo(h);
    expect(pendingCount(h)).toBe(2);
    h = redo(h);
    expect(h.edits[cellKey("a", "d")]).toBe("Z");
    expect(redo(h)).toBe(h);
    h = undo(h);
    h = apply(h, [{ rowId: "c", colKey: "d", text: "Q" }], savedText);
    expect(h.future).toEqual([]);
  });

  it("splits a key back into its parts", () => {
    expect(splitKey(cellKey("emp-001", "iban"))).toEqual({
      rowId: "emp-001", colKey: "iban" });
  });

  it("remembers at most 100 steps", () => {
    let h = EMPTY;
    for (let i = 0; i < 150; i += 1) {
      h = apply(h, [{ rowId: "a", colKey: "d", text: `v${i}` }], savedText);
    }
    expect(h.past.length).toBe(100);
  });
});

describe("ranges", () => {
  it("normalises, tests and clamps", () => {
    const r = { anchor: { row: 2, col: 1 }, focus: { row: 0, col: 0 } };
    expect(bounds(r)).toEqual({ r0: 0, r1: 2, c0: 0, c1: 1 });
    expect(inRange(r, { row: 1, col: 1 })).toBe(true);
    expect(inRange(r, { row: 3, col: 0 })).toBe(false);
    expect(clamp({ row: 9, col: -3 }, 3, 2)).toEqual({ row: 2, col: 0 });
  });
});

describe("copy, paste and fill", () => {
  it("copies a range as TSV, typed text included", () => {
    const h = apply(EMPTY, [{ rowId: "b", colKey: "d", text: "HR" }],
      savedText);
    const r = { anchor: { row: 0, col: 0 }, focus: { row: 1, col: 1 } };
    expect(copyRange(r, layout(h))).toBe("Amal\tSales\nBilal\tHR");
  });

  it("pastes a block at the anchor and skips read only cells", () => {
    const out = pasteAt(single({ row: 1, col: 0 }),
      "N1\tD1\nN2\tD2", layout());
    expect(out.changes).toEqual([{ rowId: "b", colKey: "d", text: "D1" }]);
    expect(out.skipped).toBe(3);
  });

  it("cuts a block at the edge of the grid", () => {
    const out = pasteAt(single({ row: 1, col: 1 }),
      "a\nb\nc\nd", layout());
    expect(out.changes.map((c) => c.text)).toEqual(["a"]);
    expect(out.skipped).toBe(1);
  });

  it("one value over a selection fills it", () => {
    const r = { anchor: { row: 0, col: 1 }, focus: { row: 2, col: 1 } };
    const out = pasteAt(r, "Legal", layout());
    expect(out.changes.map((c) => c.rowId)).toEqual(["a", "b"]);
    expect(out.skipped).toBe(1);
  });

  it("a pasted block is one undo step", () => {
    const out = pasteAt(single({ row: 0, col: 1 }), "X\nY", layout());
    const h = apply(EMPTY, out.changes, savedText);
    expect(pendingCount(h)).toBe(2);
    expect(pendingCount(undo(h))).toBe(0);
  });

  it("fills down from the top of the range, editable cells only", () => {
    const r = { anchor: { row: 0, col: 1 }, focus: { row: 2, col: 1 } };
    const out = fillDown(r, layout());
    expect(out.changes).toEqual([{ rowId: "b", colKey: "d",
      text: "Sales" }]);
    expect(out.skipped).toBe(1);
    expect(fillDown(single({ row: 0, col: 1 }), layout()).changes)
      .toEqual([]);
  });

  it("clears the editable cells of a range", () => {
    const r = { anchor: { row: 0, col: 0 }, focus: { row: 1, col: 1 } };
    const out = clearRange(r, layout());
    expect(out.changes.map((c) => c.rowId)).toEqual(["a", "b"]);
    expect(out.changes.every((c) => c.text === "")).toBe(true);
  });

  it("pasting nothing changes nothing", () => {
    expect(pasteAt(single({ row: 0, col: 0 }), "", layout()))
      .toEqual({ changes: [], skipped: 0 });
  });
});
