import {
  gradeLadder,
  personGrade,
  personKpis,
  reportsTo,
  roleProfile,
  roleProfiles,
  startingGrades,
  type DemoCompany,
} from "@payroll/demo-data";
import type { GradesData } from "./grades-types";

/**
 * The grades view over the demo company. Imported only by adapter.ts.
 * Each answer is worked out once per company and kept, so a chip on
 * every list row costs a map lookup.
 */
export function adaptGrades(c: DemoCompany): GradesData {
  const memo = <T>(f: (k: string) => T) => {
    const m = new Map<string, T>();
    return (k: string): T => {
      if (!m.has(k)) m.set(k, f(k));
      return m.get(k)!;
    };
  };
  const once = memo((k) => k === "ladder" ? gradeLadder(c) : []);
  const starts = memo(() => startingGrades(c));
  const of = memo((id) => personGrade(c, id));
  const role = memo((k) => roleProfile(c, k));
  return {
    ladder: () => once("ladder"),
    starting: () => starts(""),
    of,
    reportsTo: memo((id) => reportsTo(c, id)),
    role,
    roles: () => roleProfiles(c),
    roleOf: (id) => {
      const e = c.employees.find((x) => x.id === id);
      return e === undefined ? null : role(e.jobKey);
    },
    kpis: memo((id) => personKpis(c, id)),
  };
}
