import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { personFor } from "../../demo/time-off";

/**
 * Whose feedback the values report counts for a viewer. HR and the
 * General manager see everyone. Anyone else sees the people whose line
 * manager is them: the signed-in person (`meId`), not the base persona
 * of the role, so a seat held by another manager sees that manager's
 * team (the same rule `viewerOf` in desk/ctx.ts uses).
 */
export function valuesScope(d: DemoData, s: Pick<DemoState, "role" |
  "meId">): (employeeId: string) => boolean {
  if (s.role === "hr" || s.role === "gm") return () => true;
  const me = s.meId ?? personFor(d, s.role);
  return (employeeId) =>
    (d.grades.reportsTo(employeeId)?.manager?.employeeId ?? null) === me;
}
