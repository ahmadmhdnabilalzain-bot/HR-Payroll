import { buildDemoCompany } from "@payroll/demo-data/company";
import {
  demoRunRecords,
  unusedLeaveOfDemo as unusedOf,
} from "@payroll/demo-data/run-records";
import type { DemoCompany, DemoEmployee } from "@payroll/demo-data/types";
import type { RunSnapshot } from "../../src/payroll/run-types";

/**
 * The demo company's records as the API's pay run reads them. The
 * records live in demo-data (run-records.ts), shared with the web's
 * server-check reader; this file types them as the API's snapshot.
 */
export {
  BACK_PAY,
  componentsOf,
  demoEntries,
  inputsOfDemo,
  PERIOD,
  snapshotEmployee,
} from "@payroll/demo-data/run-records";
export const demo: DemoCompany = buildDemoCompany();
export const unusedLeaveOfDemo = (e: DemoEmployee) => unusedOf(e, demo);
export const demoSnapshot = (): RunSnapshot => demoRunRecords(demo);
