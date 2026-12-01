import { describe, expect, it } from "vitest";
import { dewsStatementSections }
  from "../../src/pension/statementPdf";

const table = {
  columns: ["Person", "Joined", "Tier", "Basic wage used",
    "Employer contribution", "Due by", "Status"],
  rows: [["Amal", "2023-03-01", "5.83%, first 5 years", 1000000,
    58300, "2026-11-21", "Computed, as we read it"],
  ["Omar", "-", "-", "-", "-", "-", "Not computed"]],
  total: ["Total, computed rows only (1)", "", "", 1000000, 58300, "", ""],
  note: "Sources: DIFC Employment Law, as we read it.",
  money: [3, 4],
  end: [3, 4, 5],
};

describe("dewsStatementSections", () => {
  it("builds a heading, the statement table and its note", () => {
    const s = dewsStatementSections("DEWS statement", table);
    expect(s).toHaveLength(2);
    expect(s[0]?.heading).toBe("DEWS statement");
    expect(s[0]?.table?.columns).toHaveLength(7);
    expect(s[1]?.paragraphs).toEqual([table.note]);
  });

  it("keeps the pay figures as money columns, not text", () => {
    const t = dewsStatementSections("x", table)[0]?.table;
    expect(t?.money).toEqual([3, 4]);
    expect(t?.total?.[4]).toBe(58300);
  });

  it("aligns amounts and dates to the end, names to the start", () => {
    const align = dewsStatementSections("x", table)[0]?.table?.align;
    expect(align).toEqual(["start", "start", "start", "end", "end",
      "end", "start"]);
  });

  it("does not change the rows it is given", () => {
    const before = JSON.stringify(table.rows);
    dewsStatementSections("x", table);
    expect(JSON.stringify(table.rows)).toBe(before);
  });

  it("states the note as we read it, with no compliance claim", () => {
    const note = dewsStatementSections("x", table)[1]?.paragraphs?.[0];
    expect(note).toContain("as we read it");
    expect(note).not.toMatch(/complian|accept/i);
  });
});
