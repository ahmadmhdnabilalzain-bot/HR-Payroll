import {
  unusedLeaveWholeDays,
  workforceSeed,
  type DemoCompany,
} from "@payroll/demo-data";
import type { WorkforceData } from "./intel-workforce-types";

/** Workforce intelligence data. Imported only by adapter.ts. */
export function adaptWorkforce(c: DemoCompany): WorkforceData {
  return { seed: workforceSeed(c),
    unusedLeaveDays: (id, last) => unusedLeaveWholeDays(c, id, last) };
}
