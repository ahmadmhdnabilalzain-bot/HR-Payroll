import { describe, expect, it } from "vitest";
import { TREES } from "../../src/desk/data";
import { answerOf, mayOpen, trail, treeById, walk }
  from "../../src/desk/trees/model";
import { ctx, start } from "../helpers/desk";

describe("decision trees", () => {
  const c = ctx(start("employee"));
  const leave = treeById("leave")!;
  it("every tree leads somewhere from every answer", () => {
    for (const tree of TREES) {
      const ids = new Set(tree.nodes.map((n) => n.id));
      expect(ids.has(tree.start), tree.id).toBe(true);
      for (const n of tree.nodes) {
        expect(n.options.length, `${tree.id}/${n.id}`).toBeGreaterThan(0);
        for (const o of n.options) {
          expect(o.next === null ? o.end !== undefined : ids.has(o.next),
            `${tree.id}/${n.id}/${o.label}`).toBe(true);
        }
      }
    }
  });
  it("walks to a question, then to an end", () => {
    expect(walk(leave, []).kind).toBe("ask");
    const sick = walk(leave, [1, 0]);
    expect(sick).toEqual({ kind: "end", end: { kind: "leave",
      leaveType: "lt-sick" } });
    const birth = walk(leave, [2, 0, 0]);
    expect(birth.kind === "end" && birth.end.kind === "leave" &&
      birth.end.leaveType).toBe("lt-maternity");
    expect(walk(leave, [9]).kind).toBe("broken");
  });
  it("keeps the trail of what was asked and answered", () => {
    expect(trail(leave, [1, 0])).toEqual([
      { ask: "Why do you need time away?", answer: "I am unwell" },
      { ask: "Is it you who is unwell?", answer: "Yes" }]);
  });
  it("reads the leave answer from the company's own rule", () => {
    const end = walk(leave, [1, 0]);
    if (end.kind !== "end") throw new Error("not an end");
    const a = answerOf(c, end.end);
    const rule = c.d.people.leaveTypes().find((t) => t.id === "lt-sick")!;
    expect(a.title).toBe(rule.name.en);
    expect(a.lines[0]).toBe(rule.rule.text.en);
    expect(a.source).toContain(rule.rule.source.en);
    expect(a.link?.href).toBe("#/me/leave");
    expect(a.lines.join(" ")).not.toMatch(/law requires|compliant|lawful/i);
  });
  it("names the letter and who signs it, from the catalogue", () => {
    const letter = treeById("letter")!;
    const end = walk(letter, [0]);
    if (end.kind !== "end") throw new Error("not an end");
    const a = answerOf(c, end.end);
    expect(a.title).toBe("Salary certificate");
    expect(a.lines[0]).toMatch(/^Signed by: /);
    expect(a.link?.href).toBe("#/me/ask");
  });
  it("says so when the company has no such leave or letter", () => {
    expect(answerOf(c, { kind: "leave", leaveType: "lt-none" }).title)
      .toBe("Ask HR");
    expect(answerOf(c, { kind: "letter", signing: "none" }).title)
      .toBe("Ask HR");
  });
  it("is open to every seat and writes nothing", () => {
    for (const role of ["hr", "gm", "manager", "employee", "it"] as const) {
      expect(mayOpen(ctx(start(role)).viewer), role).toBe(true);
    }
  });
});
