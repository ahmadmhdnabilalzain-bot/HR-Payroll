import { IDS } from "./examples-people";
import { GATE_STATEMENT } from "./owner/gate";
import { REPLAY_STATEMENT } from "./owner/replay";
import { COMPLIANCE_STATEMENT } from "./owner/compliance";
import { VERIFY_STATEMENT } from "./owner/verification";
import { RECOVERY_NOTE } from "./owner/corrections";
import { EXPORT_DELIVERY_NOTE, LIABILITY_NOTE } from "./owner/reports";
import { READINESS_STATEMENT } from "./owner/evidence";
import { BRIEF_STATEMENT } from "./owner/brief";

/** Plan 11 example ids. */
const X = (n: string) => `00000000-0000-4000-8000-0000000011${n}`;
export const OWNER_IDS = {
  contractSalary: X("01"),
} as const;
const AT = "2026-11-26T08:00:00Z";
const FP = "a".repeat(64);
const TOKEN = `v1.${"0".repeat(16)}.${IDS.company}.${IDS.payslip}.` +
  "A".repeat(86);
const key = { kid: "0123456789abcdef", status: "active", createdAt: AT,
  publicKeyPem: "-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEA" +
    "A".repeat(43) + "=\n-----END PUBLIC KEY-----\n" };

const change = { kind: "raise", bps: 500 };
const replayRow = {
  employeeId: IDS.employee, employeeName: "Example Person",
  status: "replayed", code: null, engineCode: null, paidGross: "9277.77",
  before: { gross: "9277.77", net: "9277.77" },
  after: { gross: "9741.66", net: "9741.66" },
  delta: { gross: "463.89", net: "463.89" }, baselineMatchesPaid: true,
  changedLines: [{ traceId: "pay.basic", before: "7777.77",
    after: "8166.66" }],
  settlement: { status: "none", before: null, after: null, delta: null },
};
const ruleLine = { id: "deadline.wps.due", label: "WPS salary due date",
  formula: "day param of the month after the period",
  inputs: { period: "2026-06" }, result: "2026-07-01", rules: [{
    key: "wpsDueDayOfNextMonth", value: "1", status: "secondary",
    packId: "ae-deadlines", packVersion: "2026-06-01",
    overridden: false }] };
const deadline = { id: "wps-salary:2026-06", kind: "wps-salary",
  period: { year: 2026, month: 6 }, dueDate: "2026-07-01",
  alertFrom: "2026-07-02", status: "upcoming", statusLabel: "Upcoming",
  doneOn: null, rule: ruleLine, productDefaults: [] };
const filing = { kind: "gpssa", period: { year: 2026, month: 6 },
  doneOn: "2026-07-14", amountDue: "1000.00", recordedBy: IDS.user,
  recordedAt: AT };
const exposure = { status: "not-assessed",
  reason: "UNSOURCED_PARAM:wpsFinePerWorkerFils" };
const check = { id: "wps-salary-last-period", label: "Salary paid",
  status: "pass", basis: "rule", rule: ruleLine, reason: null, fix: null,
  fixBy: null, exposure };
const DEADLINE_EXAMPLES = {
  Deadline: deadline,
  DeadlineList: { items: [deadline] },
  FilingPut: { doneOn: "2026-07-14", amountDue: "1000.00" },
  Filing: filing,
  FilingList: { items: [filing] },
  Exposure: exposure,
  ComplianceCheck: check,
  ComplianceScore: { asOf: "2026-07-20", checks: [check],
    score: { passed: 1, failed: 0, notAssessed: 0, notApplicable: 0,
      percent: 100 }, exposure: { computedTotal: null, computedCount: 0,
      notAssessedCount: 1 }, statement: COMPLIANCE_STATEMENT },
};

const correctionRow = { employeeId: IDS.employee,
  employeeName: "Example Person",
  before: { gross: "9277.77", net: "9277.77" },
  after: { gross: "9477.77", net: "9477.77" },
  delta: { gross: "200.00", net: "200.00" },
  lines: [{ code: "basic", before: "7777.77", after: "7977.77",
    delta: "200.00" }], settlementDelta: null };
const correctionSummary = { id: X("02"), originalRunId: IDS.payRun,
  correctionRunId: X("03"), period: { year: 2026, month: 3 },
  category: "data-entry", status: "pending", approval: null,
  totals: { grossDelta: "200.00", netDelta: "200.00",
    overpaymentCount: 0 }, recoveryNote: RECOVERY_NOTE,
  createdBy: IDS.user, createdAt: AT, closedAt: null };
const CORRECTION_EXAMPLES = {
  PayCorrectionCreate: { category: "data-entry",
    reason: "Basic salary was entered wrong",
    entries: [{ employeeId: IDS.employee, componentOverrides: [
      { code: "basic", amount: "7977.77" }] }] },
  PayCorrectionRow: correctionRow,
  PayCorrection: { ...correctionSummary,
    reason: "Basic salary was entered wrong", rows: [correctionRow] },
  PayCorrectionSummary: correctionSummary,
  PayCorrectionSummaryList: { items: [correctionSummary] },
};

const spec = { dataset: "payroll-register", columns: ["employeeNumber",
  "gross"], filters: { periodMode: "last-closed-month" } };
const info = { id: "gratuity-liability", label: "Gratuity liability",
  columns: [{ id: "gratuity", label: "Gratuity", kind: "money" }],
  notes: [LIABILITY_NOTE] };
const definition = { id: X("04"), name: "Monthly register", spec,
  status: "active", createdBy: IDS.user, createdAt: AT, updatedAt: AT };
const cadence = { kind: "monthly", day: 5 };
const schedule = { id: X("05"), definitionId: X("04"), cadence,
  format: "csv", active: true, nextRunOn: "2026-12-05",
  pausedReason: null, createdBy: IDS.user, createdAt: AT };
const exp = { id: X("06"), definitionId: X("04"), scheduleId: null,
  format: "csv", fileName: "report-2026-11-26-00000000.csv", rowCount: 1,
  createdBy: IDS.user, createdAt: AT };
const REPORT_EXAMPLES = {
  DatasetInfo: info,
  DatasetInfoList: { items: [info] },
  ReportFilters: spec.filters,
  ReportSpec: spec,
  ReportResult: { dataset: "payroll-register",
    columns: [{ id: "employeeNumber", label: "Employee number" },
      { id: "gross", label: "Gross" }], rows: [["E-1", "9277.77"]],
    notes: [], resolved: { fromPeriod: { year: 2026, month: 10 },
      toPeriod: { year: 2026, month: 10 }, asOf: "2026-11-26" },
    generatedAt: AT },
  ReportDefinition: definition,
  ReportDefinitionList: { items: [definition] },
  ReportDefinitionCreate: { name: "Monthly register", spec },
  ReportDefinitionUpdate: { status: "archived" },
  ReportSchedule: schedule,
  ReportScheduleList: { items: [schedule] },
  ReportScheduleCreate: { definitionId: X("04"), cadence, format: "csv" },
  ReportScheduleUpdate: { active: false },
  ReportExport: exp,
  ReportExportList: { items: [exp], deliveryNote: EXPORT_DELIVERY_NOTE },
  ReportExportRequest: { format: "pdf" },
};

const file = { id: X("07"), name: "licence.pdf", mime: "application/pdf",
  size: 1000, sha256: FP, uploadedAt: AT };
const item = { id: X("08"), category: "trade-licence",
  label: "Trade licence 2026", period: null, employeeId: null, file,
  supersededBy: null, addedBy: IDS.user, addedAt: AT };
const ready = { id: "trade-licence-on-file", label: "Trade licence",
  kind: "manual", status: "done", detail: null, evidenceIds: [X("08")],
  confirmedBy: IDS.user, confirmedAt: AT };
const pack = { id: X("09"), from: "2026-01-01", to: "2026-03-31",
  parts: ["payslips", "audit"], employeeCount: 1,
  fileName: "inspection-pack-2026-01-01-2026-03-31.zip", size: 2048,
  sha256: FP, kid: "0123456789abcdef", createdBy: IDS.user, createdAt: AT,
  evidenceId: X("10") };
const EVIDENCE_EXAMPLES = {
  EvidenceFile: file,
  EvidenceItem: item,
  EvidenceList: { items: [item] },
  EvidenceAdd: { fileId: X("07"), category: "trade-licence",
    label: "Trade licence 2026" },
  ReadinessItem: ready,
  ReadinessChecklist: { asOf: "2026-11-26", items: [ready],
    summary: { done: 1, open: 0, notApplicable: 0 },
    statement: READINESS_STATEMENT },
  ReadinessConfirm: { evidenceIds: [X("08")] },
  PackRequest: { from: "2026-01-01", to: "2026-03-31",
    parts: ["payslips", "audit"] },
  InspectionPack: pack,
  InspectionPackList: { items: [pack] },
};

const briefItem = { kind: "approvals-waiting", severity: "this-week",
  title: "Approvals waiting for you", count: 1,
  link: { routeId: "approvalInbox", params: {} } };

const REPLAY_EXAMPLES = {
  ReplayChange: change,
  ReplayRequest: { change },
  ReplayRow: replayRow,
  ReplayResult: { hypothetical: true, label: "HYPOTHETICAL",
    statement: REPLAY_STATEMENT, runId: IDS.payRun,
    period: { year: 2026, month: 3 }, change, param: null,
    rows: [replayRow], totals: { before: "9277.77", after: "9741.66",
      delta: "463.89", replayedCount: 1, notReplayedCount: 0 } },
};

const finding = {
  code: "VARIANCE_EXPLAINED", severity: "info",
  employeeIds: [IDS.employee], causes: ["SALARY_CHANGED"], detail: {},
  fingerprint: FP, acknowledged: null,
};

const contractSalary = {
  id: OWNER_IDS.contractSalary, employeeId: IDS.employee,
  basic: "7777.77", total: "9277.77", effectiveFrom: "2026-01-01",
  source: "mohre-contract", createdBy: IDS.user, createdAt: AT,
};

/** One valid example per Plan 11 schema. */
export const OWNER_EXAMPLES: Readonly<Record<string, unknown>> = {
  GateFinding: finding,
  GateReport: { runId: IDS.payRun, status: "needs-review",
    findings: [finding, { ...finding, code: "CONTRACT_MISMATCH",
      severity: "review", causes: [], detail: { fields: "basic" } }],
    checksNotRun: [], computedAt: AT, statement: GATE_STATEMENT },
  GateAcknowledge: { fingerprint: FP, note: "Checked with HR" },
  ContractSalary: contractSalary,
  ContractSalaryCreate: { basic: "7777.77", total: "9277.77",
    effectiveFrom: "2026-01-01", source: "mohre-contract" },
  ContractSalaryList: { items: [contractSalary] },
  ...REPLAY_EXAMPLES,
  ...DEADLINE_EXAMPLES,
  VerifyRequest: { token: TOKEN },
  VerifyResult: { status: "genuine", companyName: "Example LLC",
    employeeName: "Example Person", period: { year: 2026, month: 3 },
    gross: "9277.77", net: "9277.77", issuedAt: AT,
    statement: VERIFY_STATEMENT },
  VerificationKey: key,
  VerificationKeyList: { items: [key] },
  ...CORRECTION_EXAMPLES,
  ...REPORT_EXAMPLES,
  ...EVIDENCE_EXAMPLES,
  BriefItem: briefItem,
  OwnerBrief: { asOf: "2026-11-26", role: "owner", decisions: [briefItem],
    deadlines: [deadline], compliance: { score: { passed: 1, failed: 0,
      notAssessed: 0, notApplicable: 0, percent: 100 },
    exposure: { computedTotal: null, computedCount: 0,
      notAssessedCount: 1 } },
    payroll: { period: { year: 2026, month: 10 }, gross: "9277.77",
      previousGross: "9077.77", delta: "200.00", headcount: 1, joiners: 0,
      leavers: 0 }, gratuityLiability: { asOf: "2026-11-26",
      total: null, computedCount: 0, notComputedCount: 1 },
    statement: BRIEF_STATEMENT },
};
