import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import { registry } from "../../src/kernel/registry";

/**
 * The registry refuses two modules that claim one section, area, item
 * kind or action type. Notes, tasks and tiles had no such check, so a
 * module that reused another's id would have shadowed its rows (a
 * to-do marked done on one list, a note read on another). This checks
 * the provider ids and the ids of the rows they produce.
 */
const d = buildDemoData();
const ROLES: readonly Role[] = ["hr", "gm", "manager", "employee", "it"];
const as = (role: Role): DemoState => ({ ...INITIAL, role });

const dupes = (ids: readonly string[]): string[] =>
  [...new Set(ids.filter((x, i) => ids.indexOf(x) !== i))];

describe("ids are unique across modules", () => {
  it("note providers, task providers and tile ids", () => {
    const reg = registry();
    expect(dupes(reg.notes().map((n) => n.id))).toEqual([]);
    expect(dupes(reg.tailNotes().map((n) => n.id))).toEqual([]);
    expect(dupes(reg.tasks().map((t) => t.id))).toEqual([]);
    expect(dupes(reg.tiles().map((t) => t.id))).toEqual([]);
  });

  for (const role of ROLES) {
    it(`${role}: no two rows of the inbox share an id`, () => {
      const s = as(role);
      const reg = registry();
      const notes = reg.notes().flatMap((n) => n.provide(d, s))
        .map((r) => r.id);
      const tasks = reg.tasks().flatMap((t) => t.provide(d, s))
        .map((r) => r.id);
      expect(dupes(notes)).toEqual([]);
      expect(dupes(tasks)).toEqual([]);
      // A note and a to-do are read and done by their own id, in one
      // list of marks: the two lists never share one either.
      expect(dupes([...notes, ...tasks])).toEqual([]);
    });
  }

  it("the rows a tile provides carry the id it was registered under", () => {
    for (const role of ["hr", "gm", "manager"] as const) {
      const s = as(role);
      for (const t of registry().tiles()) {
        if (!t.boards.includes(role)) continue;
        if (t.when !== undefined && !t.when(d, s)) continue;
        expect(t.provide(d, s).id).toBe(t.id);
      }
    }
  });
});
