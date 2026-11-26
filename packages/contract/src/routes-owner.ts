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
import {
  PayCorrection,
  PayCorrectionCreate,
  PayCorrectionQuery,
  PayCorrectionSummaryList,
} from "./owner/corrections";
import { PayRunCreateHeaders } from "./payroll";
import {
  DatasetInfoList,
  ReportDefinition,
  ReportDefinitionCreate,
  ReportDefinitionList,
  ReportDefinitionUpdate,
  ReportExport,
  ReportExportList,
  ReportExportRequest,
  ReportResult,
  ReportSchedule,
  ReportScheduleCreate,
  ReportScheduleList,
  ReportScheduleUpdate,
  ReportSpec,
} from "./owner/reports";
import {
  EvidenceAdd,
  EvidenceItem,
  EvidenceList,
  EvidenceQuery,
  InspectionPack,
  InspectionPackList,
  PackRequest,
  ReadinessChecklist,
  ReadinessConfirm,
  ReadinessItemParams,
} from "./owner/evidence";
import { OwnerBrief } from "./owner/brief";
import {
  KidParams,
  VerificationKey,
  VerificationKeyList,
  VerifyRequest,
  VerifyResult,
} from "./owner/verification";
import { FileContent } from "./files";
import { IdParams } from "./primitives";
import {
  ALL_ROLES,
  OWNER,
  PAYROLL,
  pub,
  ten,
  type RouteDef,
} from "./route-def";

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

/** Task 6: verifiable payslips and the payslip PDF. */
const VERIFY: readonly RouteDef[] = [
  pub({ id: "verifyPayslip", method: "POST", path: "/v1/verify/payslip",
    body: VerifyRequest, response: VerifyResult }),
  ten(ALL_ROLES, { id: "downloadPayslipPdf", method: "GET",
    path: "/v1/payslips/{id}/pdf", ...one, response: FileContent,
    contentType: "application/pdf" }),
  ten(PAYROLL, { id: "listVerificationKeys", method: "GET",
    path: "/v1/verification-keys", response: VerificationKeyList }),
  ten(OWNER, { id: "rotateVerificationKey", method: "POST",
    path: "/v1/verification-keys/rotate", response: VerificationKey,
    status: 201, mfa: true }),
  ten(OWNER, { id: "revokeVerificationKey", method: "POST",
    path: "/v1/verification-keys/{kid}/revoke", params: KidParams,
    response: VerificationKey, mfa: true }),
];

/** Task 7: the correction record for amended pay runs. */
const CORRECTIONS: readonly RouteDef[] = [
  ten(PAYROLL, { id: "createCorrection", method: "POST",
    path: "/v1/pay-runs/{id}/corrections", ...one,
    headers: PayRunCreateHeaders, body: PayCorrectionCreate,
    response: PayCorrection, status: 201 }),
  ten(PAYROLL, { id: "listCorrections", method: "GET",
    path: "/v1/pay-run-corrections", query: PayCorrectionQuery,
    response: PayCorrectionSummaryList }),
  ten(PAYROLL, { id: "getCorrection", method: "GET",
    path: "/v1/pay-run-corrections/{id}", ...one, response: PayCorrection }),
  ten(PAYROLL, { id: "cancelCorrection", method: "POST",
    path: "/v1/pay-run-corrections/{id}/cancel", ...one,
    response: PayCorrection }),
  ten(PAYROLL, { id: "downloadCorrectionDelta", method: "GET",
    path: "/v1/pay-run-corrections/{id}/delta", ...one,
    response: FileContent, contentType: "text/csv", mfa: true }),
];

/** Task 8: payroll reports, the builder and scheduled exports. */
const REPORTS: readonly RouteDef[] = [
  ten(PAYROLL, { id: "listReportDatasets", method: "GET",
    path: "/v1/report-datasets", response: DatasetInfoList }),
  ten(PAYROLL, { id: "runReport", method: "POST", path: "/v1/reports/run",
    body: ReportSpec, response: ReportResult }),
  ten(PAYROLL, { id: "listReportDefinitions", method: "GET",
    path: "/v1/report-definitions", response: ReportDefinitionList }),
  ten(PAYROLL, { id: "createReportDefinition", method: "POST",
    path: "/v1/report-definitions", body: ReportDefinitionCreate,
    response: ReportDefinition, status: 201 }),
  ten(PAYROLL, { id: "updateReportDefinition", method: "PATCH",
    path: "/v1/report-definitions/{id}", ...one,
    body: ReportDefinitionUpdate, response: ReportDefinition }),
  ten(PAYROLL, { id: "exportReport", method: "POST",
    path: "/v1/report-definitions/{id}/exports", ...one,
    body: ReportExportRequest, response: ReportExport, status: 201,
    mfa: true }),
  ten(PAYROLL, { id: "listReportExports", method: "GET",
    path: "/v1/report-exports", response: ReportExportList }),
  ten(PAYROLL, { id: "downloadReportExport", method: "GET",
    path: "/v1/report-exports/{id}/download", ...one,
    response: FileContent, contentType: "binary",
    storedTypes: ["text/csv", "application/pdf"], mfa: true }),
  ten(PAYROLL, { id: "listReportSchedules", method: "GET",
    path: "/v1/report-schedules", response: ReportScheduleList }),
  ten(PAYROLL, { id: "createReportSchedule", method: "POST",
    path: "/v1/report-schedules", body: ReportScheduleCreate,
    response: ReportSchedule, status: 201, mfa: true }),
  ten(PAYROLL, { id: "updateReportSchedule", method: "PATCH",
    path: "/v1/report-schedules/{id}", ...one, body: ReportScheduleUpdate,
    response: ReportSchedule, mfa: true }),
];

/** Task 9: evidence locker, readiness checklist, inspection pack. */
const EVIDENCE: readonly RouteDef[] = [
  ten(PAYROLL, { id: "listEvidence", method: "GET", path: "/v1/evidence",
    query: EvidenceQuery, response: EvidenceList }),
  ten(PAYROLL, { id: "addEvidence", method: "POST", path: "/v1/evidence",
    body: EvidenceAdd, response: EvidenceItem, status: 201 }),
  ten(PAYROLL, { id: "downloadEvidence", method: "GET",
    path: "/v1/evidence/{id}/download", ...one, response: FileContent,
    contentType: "binary", mfa: true, storedTypes: ["application/pdf",
      "image/png", "image/jpeg", "application/zip"] }),
  ten(PAYROLL, { id: "getAuditReadiness", method: "GET",
    path: "/v1/audit-readiness", response: ReadinessChecklist }),
  ten(PAYROLL, { id: "confirmReadinessItem", method: "PUT",
    path: "/v1/audit-readiness/items/{itemId}", params: ReadinessItemParams,
    body: ReadinessConfirm, response: ReadinessChecklist }),
  ten(PAYROLL, { id: "generateInspectionPack", method: "POST",
    path: "/v1/inspection-packs", body: PackRequest,
    response: InspectionPack, status: 201, mfa: true }),
  ten(PAYROLL, { id: "listInspectionPacks", method: "GET",
    path: "/v1/inspection-packs", response: InspectionPackList }),
  ten(PAYROLL, { id: "downloadInspectionPack", method: "GET",
    path: "/v1/inspection-packs/{id}/download", ...one,
    response: FileContent, contentType: "application/zip", mfa: true }),
];

/** Task 10: the owner brief. */
const BRIEF: readonly RouteDef[] = [
  ten(PAYROLL, { id: "getOwnerBrief", method: "GET",
    path: "/v1/owner/brief", response: OwnerBrief }),
];

/**
 * Plan 11 (owner view, pre-pay gate, reports and evidence). Joined
 * last to ROUTES; each task appends its routes here.
 */
export const OWNER_ROUTES: readonly RouteDef[] = [
  ...GATE,
  ...REPLAY,
  ...DEADLINES,
  ...VERIFY,
  ...CORRECTIONS,
  ...REPORTS,
  ...EVIDENCE,
  ...BRIEF,
];
