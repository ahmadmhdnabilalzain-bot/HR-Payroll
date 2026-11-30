import { IDS, SALARY_SENTINEL } from "./examples-people";
import { NOT_COMPUTED_PAY } from "./payroll";
import { SALARY_FILE_STATEMENT, SIF_STATEMENT } from "./sif";

const period = { year: 2026, month: 3 };
const notComputed = [...NOT_COMPUTED_PAY];

const trace = [{
  id: "pay.basic",
  label: "Basic salary",
  formula: "entered monthly amount",
  inputs: { salaryVersion: "1" },
  result: "777777",
  rules: [],
}];

const settlement = {
  status: "computed",
  gratuity: "0.00",
  leavePay: "0.00",
  total: "0.00",
  outcome: "not-eligible",
  reason: "not eligible: 0 completed years is below the minimum",
  notComputed: ["notice pay", "deductions", "other dues"],
  trace: [],
  explanation: { en: "Sample explanation.", ar: "شرح نموذجي.",
    arReviewed: false },
  includedInSif: false,
};

const payslip = {
  id: IDS.payslip,
  payRunId: IDS.payRun,
  employeeId: IDS.employee,
  employeeName: "Sample Employee",
  period,
  lines: [{ code: "basic", label: "Basic salary", amount: SALARY_SENTINEL,
    sifBucket: "fixed", kind: "recurring", traceId: "pay.basic" }],
  gross: SALARY_SENTINEL,
  net: SALARY_SENTINEL,
  notComputed,
  settlement: null,
  trace,
  reimbursements: [],
  reimbursementTotal: "0.00",
  salaryNet: SALARY_SENTINEL,
  reimbursementNote: null,
};

const payRun = {
  id: IDS.payRun,
  period,
  status: "draft",
  createdBy: IDS.user,
  approvedBy: null,
  createdAt: "2026-03-28T08:00:00Z",
  approvedAt: null,
  inputHash: "a".repeat(64),
  employeeCount: 1,
  gross: SALARY_SENTINEL,
  notComputed,
  sifFileId: null,
  reimbursementTotal: "0.00",
  claimCount: 0,
  pendingClaimCount: 0,
  reimbursementNote: null,
};

const bankCorrection = {
  id: "00000000-0000-4000-8000-000000000094",
  payRunId: IDS.payRun,
  status: "requested",
  requestedBy: IDS.user,
  requestedAt: "2026-04-01T08:00:00Z",
  decidedBy: null,
  decidedAt: null,
  employeeIds: [IDS.employee],
  stillBlockedCount: 0,
};

const sifFile = {
  id: IDS.sifFile,
  payRunId: IDS.payRun,
  fileName: "0000000123456260401000000.SIF",
  total: SALARY_SENTINEL,
  createdAt: "2026-03-31T21:00:00Z",
  findings: [],
  errorCount: 0,
  warningCount: 0,
  statement: SIF_STATEMENT,
};

const salaryFile = {
  ...sifFile,
  fileName: "0000000123456260401000000.txt",
  statement: SALARY_FILE_STATEMENT,
};

const auditEvent = {
  id: IDS.audit,
  seq: 1,
  at: "2026-03-01T08:00:00Z",
  actorUserId: IDS.user,
  action: "company.updated",
  entityType: "company",
  entityId: IDS.company,
  data: { changed: ["wps"] },
  prevHash: "0".repeat(64),
  hash: "b".repeat(64),
};

const payTerms = {
  employeeId: IDS.employee,
  probationEndDate: null,
  normalHoursPerDay: 8,
  shiftWorker: false,
  updatedAt: "2026-03-01T08:00:00Z",
};

const payDeduction = {
  id: "00000000-0000-4000-8000-000000000095",
  employeeId: IDS.employee,
  kind: "loan",
  ref: "LN-2041",
  amount: "24000.00",
  instalment: "6000.00",
  consentOnFile: true,
  status: "open",
  taken: "0.00",
  remaining: "24000.00",
  createdBy: IDS.user,
  createdAt: "2026-03-01T08:00:00Z",
  cancelledAt: null,
};

const payrollPolicy = {
  overtimeMinMinutes: 0,
  overtimeRoundMinutes: 1,
  overtimeRounding: "nearest",
  noAccountPolicy: "hold",
  cutoffDay: null,
  oneOffCap: null,
  unjustifiedDeductionDays: 1,
  accountsPolicy: "uae",
  version: 0,
  setBy: null,
  setAt: null,
};

const absenceDecisionInput = {
  employeeId: IDS.employee,
  date: "2026-03-12",
  decision: "unjustified",
};

const payRunChain = {
  configured: true,
  version: 1,
  steps: [{ who: "hr", mfaStepUp: false },
    { who: "finance", mfaStepUp: false },
    { who: "owner", mfaStepUp: true }],
  setBy: IDS.user,
  setAt: "2026-03-01T08:00:00Z",
};

const approvalChain = {
  version: 1,
  steps: [
    { position: 1, who: "hr", mfaStepUp: false, signedBy: IDS.user,
      signedAt: "2026-03-28T08:00:00Z" },
    { position: 2, who: "finance", mfaStepUp: false, signedBy: null,
      signedAt: null },
    { position: 3, who: "owner", mfaStepUp: true, signedBy: null,
      signedAt: null }],
  next: 2,
};

export const PAY_EXAMPLES: Record<string, unknown> = {
  PayRunChain: payRunChain,
  PayRunChainInput: { steps: payRunChain.steps },
  PayGroupChain: { ...payRunChain, group: "ops", inherited: false,
    appliesToRuns: false },
  PayGroupChainList: { items: [{ ...payRunChain, group: "ops",
    inherited: false, appliesToRuns: false }] },
  PayRunApprovalChain: approvalChain,
  PayrollPolicy: payrollPolicy,
  AbsenceDecisionInput: absenceDecisionInput,
  AbsenceDecision: { ...absenceDecisionInput, version: 1,
    decidedBy: IDS.user, decidedAt: "2026-03-28T08:00:00Z" },
  UnexplainedAbsenceList: { items: [{ employeeId: IDS.employee,
    date: "2026-03-12", decision: null }] },
  PayTerms: payTerms,
  PayDeduction: payDeduction,
  PayDeductionList: { items: [payDeduction] },
  Settlement: settlement,
  Payslip: payslip,
  PayslipList: { items: [payslip] },
  PayRun: payRun,
  PayRunList: { items: [payRun] },
  AccountCorrection: bankCorrection,
  AccountCorrectionList: { items: [bankCorrection] },
  SifFile: sifFile,
  SifText: "SCR,...\n",
  SalaryFile: salaryFile,
  SalaryText: "SCR,...\n",
  AuditEventPage: { items: [auditEvent], nextBefore: null },
  AuditVerifyResult: { ok: true, checked: 1, firstBadSeq: null },
};
