import {
  OPS_ACCESS_ROLES,
  OPS_AS_OF,
  OPS_CONTRACTORS,
  OPS_HOLIDAYS,
  OPS_INCOMING,
  OPS_ISSUES,
  OPS_ITEM_TYPES,
  OPS_MEETINGS,
  OPS_OCCUPANCY,
  OPS_PAST_HIRES,
  OPS_RECOGNITION,
  OPS_SITES,
  OPS_STOCK,
  OPS_UNITS,
  opsAccessHolders,
  opsRamadanCut,
  type DemoCompany,
} from "@payroll/demo-data";
import type { IntelOpsData } from "./intel-ops-types";

/** Intelligence and operations data. Imported only by adapter.ts. */
export function adaptIntelOps(c: DemoCompany): IntelOpsData {
  return { asOf: OPS_AS_OF, holidays: OPS_HOLIDAYS,
    ramadanCut: opsRamadanCut, sites: OPS_SITES,
    access: opsAccessHolders(c), accessRoles: OPS_ACCESS_ROLES,
    pastHires: OPS_PAST_HIRES,
    recognition: OPS_RECOGNITION, meetings: OPS_MEETINGS,
    itemTypes: OPS_ITEM_TYPES, stock: OPS_STOCK, issues: OPS_ISSUES,
    units: OPS_UNITS, occupancy: OPS_OCCUPANCY, incoming: OPS_INCOMING,
    contractors: OPS_CONTRACTORS };
}
