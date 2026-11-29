import {
  DEPARTMENT_HEADS,
  OKR_SOURCE_NAME,
  okrLive,
  okrSeed,
  STAFF_SOURCE_NAME,
  type DemoCompany,
} from "@payroll/demo-data";
import type { OkrData } from "./okr-types";

/** OKR data. Imported only by adapter.ts. */
export function adaptOkr(c: DemoCompany): OkrData {
  const seed = okrSeed(c);
  return { seed, heads: DEPARTMENT_HEADS,
    live: (s) => okrLive(c, s),
    sourceName: (s) => s.kind === "goal" ? OKR_SOURCE_NAME
      : STAFF_SOURCE_NAME };
}
