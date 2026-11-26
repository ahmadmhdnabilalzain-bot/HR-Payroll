import {
  ContractSalary,
  ContractSalaryCreate,
  ContractSalaryList,
  GateAcknowledge,
  GateReport,
} from "./owner/gate";
import { ReplayRequest, ReplayResult } from "./owner/replay";
import { IdParams } from "./primitives";
import { PAYROLL, ten, type RouteDef } from "./route-def";

const one = { params: IdParams };

/** Task 2: the pre-pay gate and contract salary figures. */
const GATE: readonly RouteDef[] = [
  ten(PAYROLL, { id: "getPayRunGate", method: "GET",
    path: "/v1/pay-runs/{id}/gate", ...one, response: GateReport }),
  ten(PAYROLL, { id: "acknowledgeGateFinding", method: "POST",
    path: "/v1/pay-runs/{id}/gate/acknowledgements", ...one,
    body: GateAcknowledge, response: GateReport }),
  ten(PAYROLL, { id: "listContractSalaries", method: "GET",
    path: "/v1/employees/{id}/contract-salaries", ...one,
    response: ContractSalaryList }),
  ten(PAYROLL, { id: "createContractSalary", method: "POST",
    path: "/v1/employees/{id}/contract-salaries", ...one,
    body: ContractSalaryCreate, response: ContractSalary, status: 201 }),
];

/** Task 4: what-if and rule-change replay (never stored). */
const REPLAY: readonly RouteDef[] = [
  ten(PAYROLL, { id: "replayPayRun", method: "POST",
    path: "/v1/pay-runs/{id}/replay", ...one, body: ReplayRequest,
    response: ReplayResult }),
];

/**
 * Plan 11 (owner view, pre-pay gate, reports and evidence). Joined
 * last to ROUTES; each task appends its routes here.
 */
export const OWNER_ROUTES: readonly RouteDef[] = [
  ...GATE,
  ...REPLAY,
];
