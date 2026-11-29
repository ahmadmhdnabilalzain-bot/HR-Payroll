import {
  apprGoalsOf,
  apprSeed,
  type ApprGoal,
  type DemoCompany,
} from "@payroll/demo-data";
import type { AppraisalData } from "./appraisal-types";

/** The appraisal view over the demo company (imported by adapter.ts). */
export function adaptAppraisal(c: DemoCompany): AppraisalData {
  const seed = apprSeed(c);
  const goals = new Map<string, ApprGoal[]>();
  const closed = new Set(seed.cycles.filter((x) => x.locked)
    .map((x) => x.id));
  return {
    cycles: () => seed.cycles.map((x) => ({ ...x })),
    reviews: (id) => id === undefined ? seed.reviews
      : seed.reviews.filter((r) => r.cycleId === id),
    goals: (id) => {
      if (!goals.has(id)) goals.set(id, apprGoalsOf(c, id));
      return goals.get(id)!;
    },
    history: (id) => seed.reviews.filter((r) => r.employeeId === id &&
      closed.has(r.cycleId) && r.final !== null),
  };
}
