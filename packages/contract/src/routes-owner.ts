import {
  ContractSalary,
  ContractSalaryCreate,
  ContractSalaryList,
  GateAcknowledge,
  GateReport,
} from "./owner/gate";
import { ComplianceScore } from "./owner/compliance";
import {
  DeadlineList,
  DeadlineQuery,
  Filing,
  FilingList,
  FilingParams,
  FilingPut,
  FilingQuery,
} from "./owner/deadlines";
import { ReplayRequest, ReplayResult } from "./owner/replay";
import { FileContent } from "./files";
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

/** Task 5: the deadline calendar, filing records and the score. */
const DEADLINES: readonly RouteDef[] = [
  ten(PAYROLL, { id: "listDeadlines", method: "GET",
    path: "/v1/deadlines", query: DeadlineQuery, response: DeadlineList }),
  ten(PAYROLL, { id: "downloadDeadlinesIcs", method: "GET",
    path: "/v1/deadlines/ics", query: DeadlineQuery, response: FileContent,
    contentType: "text/calendar" }),
  ten(PAYROLL, { id: "listFilings", method: "GET", path: "/v1/filings",
    query: FilingQuery, response: FilingList }),
  ten(PAYROLL, { id: "putFiling", method: "PUT",
    path: "/v1/filings/{kind}/{year}/{month}", params: FilingParams,
    body: FilingPut, response: Filing }),
  ten(PAYROLL, { id: "getComplianceScore", method: "GET",
    path: "/v1/compliance/score", response: ComplianceScore }),
];

/**
 * Plan 11 (owner view, pre-pay gate, reports and evidence). Joined
 * last to ROUTES; each task appends its routes here.
 */
export const OWNER_ROUTES: readonly RouteDef[] = [
  ...GATE,
  ...REPLAY,
  ...DEADLINES,
];
