import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { reduce } from "../../src/demo/state";
import { deskPages } from "../../src/desk/pages";
import { d, start } from "../helpers/desk";

/**
 * The trail reaches IT and every item history, so a desk line must
 * carry the action and the idea's verb and nothing about a person: no
 * other staff member's name, no staff id, no typed note, no amount, and
 * no link to an item (a record's id names a person, and the audit
 * reader may not be allowed to open it).
 */
describe("the audit line of every desk step", () => {
  const actor = d.people.person("emp-028")!.name.en;
  const others = d.people.people().map((p) => p.name.en)
    .filter((n) => n !== actor);
  const note = "Private note about Rafiq Hossain, AED 4,992.00";
  const verbs = deskPages().flatMap((p) => Object.keys(p.verbs)
    .map((kind) => ({ page: p, kind })));

  it("has a verb to test for every idea that records anything", () => {
    expect(verbs.length).toBeGreaterThanOrEqual(9);
    for (const p of deskPages()) {
      if (Object.keys(p.verbs).length === 0) {
        expect(p.item, `${p.id} records nothing, so has no item`)
          .toBeUndefined();
      }
    }
  });

  for (const { page, kind } of verbs) {
    it(`${page.id} / ${kind}: no name, id, note, amount or item link`, () => {
      const s0 = start("hr");
      const entry = { idea: page.id, kind, ref: "emp-018_2026-11-16",
        by: "emp-028", on: d.people.asOf, note,
        data: { taskId: "task-new-1", stepId: "visa" } };
      const log = auditFor({ type: "desk-log", role: s0.role, entry }, s0, d);
      expect(log, "a line is written").not.toBeNull();
      const s1 = reduce(s0, { type: "desk-log", role: s0.role, entry });
      const undo = auditFor({ type: "desk-unlog", seq: 1 }, s1, d);
      expect(undo, "an undo is its own line").not.toBeNull();
      for (const line of [log!, undo!]) {
        const text = `${line.summary} ${line.subject.label} ` +
          `${line.subject.id} ${line.subject.kind}`;
        for (const n of others) expect(text, n).not.toContain(n);
        expect(text).not.toMatch(/emp-\d|task-new|visa|Private|AED|\d,\d{3}/);
        expect(line.subject.id).toMatch(/^desk-\d+$/);
        expect(line.subject.type, "no item link").toBeUndefined();
        expect(line.subject.personId ?? null, "no person").toBeNull();
        expect(line.summary).toContain(actor);
        expect(["people.desk-step", "people.desk-step-undone"])
          .toContain(line.action);
      }
    });
  }
});
