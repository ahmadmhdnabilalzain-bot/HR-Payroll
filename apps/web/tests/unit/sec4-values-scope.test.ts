import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { valueReport, type ValuesRead } from "../../src/perf/values/selectors";
import { valuesScope } from "../../src/perf/values/scope";
import { VALUES_INITIAL } from "../../src/perf/values/state";

/**
 * The values report counts only the people a viewer manages. A seat
 * with role "manager" that is signed in as another manager (meId) must
 * see that manager's team, not the base manager persona's team. Each
 * case fails with the old rule (the role's persona, `personFor`).
 */
const d = buildDemoData();
const people = d.people.people().map((p) => p.id);
const managerOf = (id: string): string | null =>
  d.grades.reportsTo(id)?.manager?.employeeId ?? null;
const reportsOf = (m: string): string[] =>
  people.filter((id) => managerOf(id) === m);

const BASE = d.people.personas().managerId;
const R1 = reportsOf(BASE)[0] ?? "";
const M2 = people.find((id) => id !== BASE && reportsOf(id).length > 0)
  ?? "";
const R2 = reportsOf(M2)[0] ?? "";

describe("values report scope follows the signed-in person", () => {
  it("the fixture has two managers, each with a report", () => {
    expect(R1).not.toBe("");
    expect(M2).not.toBe("");
    expect(R2).not.toBe("");
    expect(managerOf(R1)).toBe(BASE);
    expect(managerOf(R2)).toBe(M2);
  });

  it("the base manager sees their own team, not the other team", () => {
    const inScope = valuesScope(d, { role: "manager", meId: null });
    expect(inScope(R1)).toBe(true);
    expect(inScope(R2)).toBe(false);
  });

  it("a manager seat signed in as M2 does not see the base team", () => {
    const inScope = valuesScope(d, { role: "manager", meId: M2 });
    expect(inScope(R1)).toBe(false);
  });

  it("a manager seat signed in as M2 sees M2's team", () => {
    const inScope = valuesScope(d, { role: "manager", meId: M2 });
    expect(inScope(R2)).toBe(true);
  });

  it("HR and the General manager see everyone", () => {
    for (const role of ["hr", "gm"] as const) {
      const inScope = valuesScope(d, { role, meId: null });
      expect(inScope(R1), role).toBe(true);
      expect(inScope(R2), role).toBe(true);
    }
  });

  it("the report counts seat M2's figures by M2's team", () => {
    const valueId = VALUES_INITIAL.perfValues[0]?.id ?? "";
    const entry = (toId: string) => ({ toId, on: "2026-06-10",
      valueIds: [valueId], visibility: "manager" as const });
    const read: ValuesRead = { perfValues: VALUES_INITIAL.perfValues,
      perfFeedback: [entry(R1), entry(R2)] };
    const teams = (meId: string): string[] => (valueReport(read,
      "2026-01-01", "2026-12-31", managerOf,
      valuesScope(d, { role: "manager", meId }))
      .find((r) => r.valueId === valueId)?.byTeam ?? [])
      .map((t) => t.managerId);
    expect(teams(M2)).toEqual([M2]);
    expect(teams(BASE)).toEqual([BASE]);
  });
});
