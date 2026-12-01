import type { z } from "zod";
import * as attendance from "./attendance";
import * as audit from "./audit";
import * as company from "./company";
import * as department from "./department";
import * as employee from "./employee";
import { ApiErrorBody } from "./errors";
import { BI_SCHEMAS } from "./registry-bi";
import { CHANNEL_SCHEMAS } from "./registry-channels";
import { CRM_SCHEMAS } from "./registry-crm";
import { HELPDESK_SCHEMAS } from "./registry-helpdesk";
import { DOCUMENT_SCHEMAS } from "./registry-documents";
import { EXPENSE_SCHEMAS } from "./registry-expenses";
import { FILE_LIFE_SCHEMAS } from "./registry-file-life";
import { LEDGER_SCHEMAS } from "./registry-ledger";
import { MESSAGING_PRIVACY_SCHEMAS } from "./registry-messaging";
import { MONITOR_SCHEMAS } from "./registry-monitor";
import { WARNING_SCHEMAS } from "./registry-warnings";
import { MONTH_END_SCHEMAS } from "./registry-month-end";
import { PAYABLES_SCHEMAS } from "./registry-payables";
import { OTHER_PAY_SCHEMAS } from "./registry-other-payments";
import { PAY_CORRECTION_SCHEMAS } from "./registry-pay-corrections";
import { PAYMENT_SCHEMAS } from "./registry-payment";
import { PAY_LEAVER_SCHEMAS } from "./registry-pay-leaver";
import { EXIT_POLICY_SCHEMAS } from "./registry-exit-policy";
import { PRO_SCHEMAS } from "./registry-pro";
import { PURCHASE_SCHEMAS } from "./registry-purchase";
import { TENANT_SCHEMAS } from "./registry-tenant";
import { DEVICE_SCHEMAS } from "./registry-time-devices";
import { READER_SCHEMAS } from "./registry-time-reader";
import * as leave from "./leave";
import * as lists from "./lists";
import * as payroll from "./payroll";
import * as absence from "./payroll-absence";
import * as chain from "./payroll-chain";
import * as chainGroups from "./payroll-chain-groups";
import * as corrections from "./payroll-corrections";
import * as records from "./payroll-records";
import * as policy from "./payroll-policy";
import { Health, NoContent } from "./primitives";
import { HR_SCHEMAS } from "./registry-hr";
import { SECURITY_SCHEMAS } from "./registry-security";
import * as sif from "./sif";
import * as trace from "./trace";
import * as user from "./user";
import { TIME_SCHEMAS } from "./registry-time";

/** Named schemas: OpenAPI components and the keys of `EXAMPLES`. */
export const SCHEMAS: Readonly<Record<string, z.ZodType>> = {
  Health,
  NoContent,
  ApiErrorBody,
  ...pick(company, ["Company", "CompanyUpdate", "SignupRequest",
    "WpsRouteUpdate"]),
  ...pick(user, ["User", "Membership", "LoginRequest", "LoginResponse",
    "Me", "InviteRequest", "InviteResponse", "AcceptInviteRequest",
    "MfaEnrolRequest", "MfaEnrolResponse", "MfaConfirmRequest",
    "MfaStepUpRequest", "PasswordChange", "PasswordConfirm",
    "PasswordResetRequest", "PasswordResetConfirm", "RecoveryCodes",
    "MfaRecoverRequest",
    "CompanyUser",
    "RoleChange"]),
  ...pick(department, ["Department", "DepartmentCreate",
    "DepartmentUpdate"]),
  ...pick(employee, ["SalaryComponent", "SalaryUpdate", "BankDetails",
    "BankMasked", "EmployeeCreate", "EmployeeUpdate", "EmployeeView"]),
  ...pick(leave, ["LeaveType", "LeaveTypeCreate", "LeaveTypeUpdate",
    "LeaveRequest", "LeaveRequestCreate", "LeaveDecision",
    "LeaveAdjustmentCreate", "LeaveAdjustment", "LeaveBalance"]),
  ...pick(attendance, ["AttendanceRecord", "AttendanceCorrection"]),
  ...pick(trace, ["TraceRule", "TraceLine"]),
  ...pick(payroll, ["PayRunEntry", "PayRunCreate", "PayRunProblem",
    "PayRun", "PayslipLine", "Settlement", "Payslip"]),
  ...pick(absence, ["AbsenceDecisionInput", "AbsenceDecision",
    "UnexplainedAbsenceList"]),
  ...pick(corrections, ["AccountCorrection", "AccountCorrectionList"]),
  ...pick(policy, ["PayrollPolicyInput", "PayrollPolicy"]),
  ...pick(chain, ["PayRunChainInput", "PayRunChain", "PayRunApprovalChain"]),
  ...pick(chainGroups, ["PayGroupChain", "PayGroupChainList"]),
  ...pick(records, ["PayTermsUpdate", "PayTerms", "PayDeductionCreate",
    "PayDeduction", "PayDeductionList"]),
  ...pick(sif, ["Finding", "SifFile", "SifText", "SalaryFile",
    "SalaryText"]),
  ...pick(audit, ["AuditEvent", "AuditVerifyResult", "AuditEventPage"]),
  ...pick(lists, Object.keys(lists)),
  ...TIME_SCHEMAS,
  ...HR_SCHEMAS,
  ...SECURITY_SCHEMAS,
  ...EXPENSE_SCHEMAS,
  ...CHANNEL_SCHEMAS,
  ...DOCUMENT_SCHEMAS,
  ...LEDGER_SCHEMAS,
  ...PAYABLES_SCHEMAS,
  ...PAY_CORRECTION_SCHEMAS,
  ...PAYMENT_SCHEMAS,
  ...OTHER_PAY_SCHEMAS,
  ...FILE_LIFE_SCHEMAS,
  ...MONTH_END_SCHEMAS,
  ...PAY_LEAVER_SCHEMAS,
  ...TENANT_SCHEMAS,
  ...DEVICE_SCHEMAS,
  ...READER_SCHEMAS,
  ...MONITOR_SCHEMAS,
  ...WARNING_SCHEMAS,
  ...BI_SCHEMAS,
  ...EXIT_POLICY_SCHEMAS,
  ...PRO_SCHEMAS,
  ...MESSAGING_PRIVACY_SCHEMAS,
  ...CRM_SCHEMAS,
  ...HELPDESK_SCHEMAS,
  ...PURCHASE_SCHEMAS,
};

function pick(
  mod: Record<string, unknown>,
  names: readonly string[],
): Record<string, z.ZodType> {
  const out: Record<string, z.ZodType> = {};
  for (const n of names) {
    const s = mod[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    out[n] = s as z.ZodType;
  }
  return out;
}

/** The registered name of a schema object, or null. */
export function schemaName(s: z.ZodType): string | null {
  for (const [name, v] of Object.entries(SCHEMAS)) if (v === s) return name;
  return null;
}
