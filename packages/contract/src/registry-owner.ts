import type { z } from "zod";
import * as gate from "./owner/gate";
import * as replay from "./owner/replay";
import * as compliance from "./owner/compliance";
import * as deadlines from "./owner/deadlines";
import * as verification from "./owner/verification";
import * as corrections from "./owner/corrections";
import * as reports from "./owner/reports";
import * as evidence from "./owner/evidence";
import * as brief from "./owner/brief";

/** Plan 11's named schemas (OpenAPI components and EXAMPLES keys). */
const NAMES: [Record<string, unknown>, string[]][] = [
  [gate, ["GateFinding", "GateReport", "GateAcknowledge",
    "ContractSalary", "ContractSalaryCreate", "ContractSalaryList"]],
  [replay, ["ReplayChange", "ReplayRequest", "ReplayRow", "ReplayResult"]],
  [deadlines, ["Deadline", "DeadlineList", "FilingPut", "Filing",
    "FilingList"]],
  [compliance, ["Exposure", "ComplianceCheck", "ComplianceScore"]],
  [verification, ["VerifyRequest", "VerifyResult", "VerificationKey",
    "VerificationKeyList"]],
  [corrections, ["PayCorrectionCreate", "PayCorrectionRow", "PayCorrection",
    "PayCorrectionSummary", "PayCorrectionSummaryList"]],
  [reports, ["DatasetInfo", "DatasetInfoList", "ReportFilters",
    "ReportSpec", "ReportResult", "ReportDefinition", "ReportDefinitionList",
    "ReportDefinitionCreate", "ReportDefinitionUpdate", "ReportSchedule",
    "ReportScheduleList", "ReportScheduleCreate", "ReportScheduleUpdate",
    "ReportExport", "ReportExportList", "ReportExportRequest"]],
  [evidence, ["EvidenceFile", "EvidenceItem", "EvidenceList", "EvidenceAdd",
    "ReadinessItem", "ReadinessChecklist", "ReadinessConfirm",
    "PackRequest", "InspectionPack", "InspectionPackList"]],
  [brief, ["BriefItem", "OwnerBrief"]],
];

export const OWNER_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries(NAMES.flatMap(([mod, names]) => names.map((n) => {
    const s = mod[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType];
  })));
