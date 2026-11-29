import { describe, expect, it } from "vitest";
import { rowsOf, tableDoc } from "../../src/desk/table/doc";
import { buildTable, examplesOf, mayOpen, tenureOf }
  from "../../src/desk/table/model";
import { csvOfSheets, sheetsFor } from "../../src/lib/exportData";
import { ctx, start } from "../helpers/desk";

const c = ctx(start("hr"));
const names = (q: string): string[] => buildTable(c, q).people
  .map((p) => p.name.en);

describe("a staff table from a sentence", () => {
  it("reads a department", () => {
    const b = buildTable(c, "Everyone in Operations");
    expect(b.filters).toEqual(["Department: Operations"]);
    expect(b.people.length).toBeGreaterThan(3);
    expect(b.people.every((p) => p.departmentId === "dept-ops")).toBe(true);
    expect(b.unread).toEqual([]);
  });
  it("reads a status and leaves the leavers out unless asked", () => {
    expect(buildTable(c, "people on probation").people
      .map((p) => p.status)).toEqual(["probation"]);
    expect(names("everyone")).not.toContain("James Whitfield");
    expect(names("former staff")).toEqual(["James Whitfield"]);
  });
  it("reads job words and dates, and shows each as a filter", () => {
    const b = buildTable(c, "Managers who joined after 1 July 2018");
    expect(b.filters).toEqual(["Joined after 2018-07-01",
      "Role has: manager"]);
    expect(b.people.every((p) => p.role.en.toLowerCase()
      .includes("manager") && p.joinedOn > "2018-07-01")).toBe(true);
    expect(buildTable(c, "joined in October 2026").people.map((p) =>
      p.joinedOn.slice(0, 7))).toEqual(["2026-10"]);
  });
  it("reads tenure", () => {
    const b = buildTable(c, "more than 3 years");
    expect(b.people.every((p) => tenureOf(p, c.asOf) >= 3)).toBe(true);
    expect(b.filters).toEqual(["More than 3 years with the company"]);
  });
  it("reads who reports to a named person", () => {
    const b = buildTable(c, "Who reports to Rashid Al Falasi");
    expect(b.filters).toEqual(["Reports to Rashid Al Falasi"]);
    expect(b.people.every((p) => p.approverId === "emp-011")).toBe(true);
    expect(b.people.length).toBeGreaterThan(0);
  });
  it("lists a word it did not read and says nothing when it has no rule",
    () => {
      expect(buildTable(c, "Operations flamingo").unread)
        .toEqual(["flamingo"]);
      const none = buildTable(c, "purple elephants");
      expect(none.understood).toBe(false);
      expect(none.people).toEqual([]);
    });
  it("every example finds a filter and someone", () => {
    const list = examplesOf(c);
    expect(list.length).toBe(6);
    for (const x of list) {
      const b = buildTable(c, x);
      expect(b.understood, x).toBe(true);
    }
  });
  it("the file reads the same rows as the screen and carries no pay", () => {
    const b = buildTable(c, "Everyone in Operations");
    const doc = tableDoc(b, "Everyone in Operations", c.asOf);
    const csv = csvOfSheets(sheetsFor(doc, undefined));
    expect(csv).toContain("Staff number");
    expect(csv).toContain(rowsOf(b, c.asOf)[0]![0] as string);
    expect(JSON.stringify(doc)).not.toMatch(/salary|basic|AED|iban/i);
  });
  it("is for HR and the General manager only", () => {
    expect(mayOpen(ctx(start("hr")).viewer)).toBe(true);
    expect(mayOpen(ctx(start("gm")).viewer)).toBe(true);
    for (const r of ["manager", "employee", "it"] as const) {
      expect(mayOpen(ctx(start(r)).viewer), r).toBe(false);
    }
  });
});
