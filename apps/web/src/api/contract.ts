/**
 * The only file that imports @payroll/contract. Wire money (the
 * string "1234.00") is converted to Fils here and nowhere else; the
 * rest of the app sees `App<Name>` types with Fils amounts.
 */
import {
  type EmployeeView,
  type PayCorrection,
  type PayCorrectionCreate,
  type PayCorrectionEffect,
  type PayCorrectionLine,
  type PayRun,
  type PayRunCreate,
  type PayRunEntry,
  type Payslip,
  type PayslipLine,
  type ReimbursementLine,
  type SalaryComponent,
  type Settlement,
  type SifFile,
} from "@payroll/contract";
import { fils, parseAed, type Fils } from "@payroll/engine";

/** CRM and sales (LEDGER 24dk): the shapes and the four templates as
 * data, shared by the demo store, the engine and the API. */
export {
  CRM_MAX_FILS,
  CRM_TEMPLATES,
  CrmTemplate,
  CrmTemplateEdits,
} from "@payroll/contract";
export type {
  CrmActivity, CrmActivityKind, CrmAttachment, CrmCompany, CrmContact,
  CrmLead,
  CrmEvent, CrmField, CrmNudgeRule, CrmOpportunity, CrmQuote,
  CrmQuoteLine, CrmQuoteRule, CrmQuoteState, CrmQuoteVersion,
  CrmRecordKind, CrmRenewal, CrmRenewalRule, CrmSettings, CrmStage,
  CrmValues, CrmVocabulary,
} from "@payroll/contract";

/** The document reader's result as a draft bill (Payables). */
export { billReadingFrom } from "@payroll/contract";
export type {
  MapContext,
  MapResult,
  ReaderResult,
} from "@payroll/contract";

export {
  ApiErrorBody,
  BLOCKED_REASON_CODES,
  ERROR_CODES,
  ERROR_STATUS,
  EXAMPLE_IDS,
  EXAMPLES,
  IBAN_SENTINEL,
  NOT_COMPUTED_PAY,
  PAY_TRACE_RESULT,
  PayRunProblem,
  ROUTES,
  routeById,
  SERVICE_UNPAID_LEAVE_NOT_ENTERED,
  SIF_STATEMENT,
  SIF_STATEMENT_UNCONFIRMED,
} from "@payroll/contract";
export type {
  SupportAccessLogEntry,
  SupportDecisionCode,
  SupportScope,
  SupportSeat,
  SupportSeatStatus,
  AttendanceQuery,
  AttendanceRecord,
  AuditEvent,
  AuditVerifyResult,
  BankDetails,
  BankMasked,
  Company,
  CompanyUpdate,
  CompanyUser,
  Department,
  ErrorCode,
  ErrorDetail,
  Finding,
  InviteRequest,
  InviteResponse,
  LeaveBalance,
  LeaveDecision,
  LeaveRequest,
  LeaveRequestCreate,
  LeaveType,
  LoginRequest,
  LoginResponse,
  Me,
  Membership,
  MfaEnrolResponse,
  Period,
  Role,
  RouteDef,
  RuleStatus,
  SifBucket,
  TraceLine,
  TraceRule,
  User,
  WorkerClass,
  WpsRouteUpdate,
} from "@payroll/contract";
export type {
  ChainWho,
  PayCorrection as WirePayCorrection,
  PayCorrectionCreate as WirePayCorrectionCreate,
  PayCorrectionDirection,
  PayCorrectionEffect as WirePayCorrectionEffect,
  PayCorrectionKind,
  PayCorrectionLine as WirePayCorrectionLine,
  PayCorrectionStatus,
} from "@payroll/contract";
/** Wire shapes, for adapters that hold validated bodies. */
export type {
  AuditEventPage as WireAuditPage,
  CompanyUser as WireCompanyUser,
  EmployeeView as WireEmployee,
  PayRun as WirePayRun,
  PayRunCreate as WirePayRunCreate,
  Payslip as WirePayslip,
  SifFile as WireSifFile,
} from "@payroll/contract";

type Money<T, K extends keyof T> = Omit<T, K> & { [P in K]: Fils };

export type AppSalaryComponent = Money<SalaryComponent, "amount">;
export type AppEmployee = Omit<EmployeeView, "salary"> & {
  salary: AppSalaryComponent[] | null;
};
export type AppPayRun = Money<PayRun, "gross" | "reimbursementTotal">;
export type AppReimbursementLine = Money<ReimbursementLine, "amount">;
export type AppPayslipLine = Money<PayslipLine, "amount">;
type Computed = Extract<Settlement, { status: "computed" }>;
export type AppSettlement =
  | Money<Computed, "gratuity" | "leavePay" | "total">
  | Extract<Settlement, { status: "refused" }>;
export type AppPayslip = Omit<
  Money<Payslip, "gross" | "net" | "salaryNet" | "reimbursementTotal">,
  "lines" | "settlement" | "reimbursements"
> & { lines: AppPayslipLine[]; settlement: AppSettlement | null;
  reimbursements: AppReimbursementLine[] };
export type AppSifFile = Money<SifFile, "total">;

type Override = { code: string; amount: Fils };
type OneOff = NonNullable<PayRunEntry["oneOffs"]>[number];
export type AppPayRunEntry = {
  employeeId: string;
  componentOverrides?: Override[];
  oneOffs?: (Omit<OneOff, "amount"> & { amount: Fils })[];
  unusedLeaveDays?: number;
  /** Leavers only; omitted means 0 and the settlement says so. */
  serviceUnpaidLeaveDays?: number;
};
export type AppPayRunCreate = {
  period: PayRunCreate["period"];
  entries: AppPayRunEntry[];
};

/** Wire money to Fils; a malformed string throws INVALID_AMOUNT. */
export function fromWireMoney(m: string): Fils {
  if (!/^\d{1,9}\.\d{2}$/.test(m)) {
    throw new Error(`INVALID_AMOUNT: not wire money: "${m}"`);
  }
  return parseAed(m);
}

/** A bigint of fils to wire money (the mock handlers' helper). */
export const bigToWire = (n: bigint): string => toWireMoney(fils(n));

/** Fils to wire money, two decimals; negative throws. */
export function toWireMoney(f: Fils): string {
  if (f < 0n) {
    throw new Error(`NEGATIVE_AMOUNT: ${f.toString()} fils`);
  }
  const frac = (f % 100n).toString().padStart(2, "0");
  return `${(f / 100n).toString()}.${frac}`;
}

const from = fromWireMoney;
const to = toWireMoney;

export function fromWireEmployee(w: EmployeeView): AppEmployee {
  const salary = w.salary?.map((c) => ({ ...c, amount: from(c.amount) }));
  return { ...w, salary: salary ?? null };
}

export function toWireEmployee(a: AppEmployee): EmployeeView {
  const salary = a.salary?.map((c) => ({ ...c, amount: to(c.amount) }));
  return { ...a, salary: salary ?? null };
}

export const fromWirePayRun = (w: PayRun): AppPayRun =>
  ({ ...w, gross: from(w.gross),
    reimbursementTotal: from(w.reimbursementTotal) });
export const toWirePayRun = (a: AppPayRun): PayRun =>
  ({ ...a, gross: to(a.gross),
    reimbursementTotal: to(a.reimbursementTotal) });
export const fromWireSifFile = (w: SifFile): AppSifFile =>
  ({ ...w, total: from(w.total) });
export const toWireSifFile = (a: AppSifFile): SifFile =>
  ({ ...a, total: to(a.total) });

export function fromWireSettlement(w: Settlement): AppSettlement {
  if (w.status === "refused") return w;
  return { ...w, gratuity: from(w.gratuity), leavePay: from(w.leavePay),
    total: from(w.total) };
}

export function toWireSettlement(a: AppSettlement): Settlement {
  if (a.status === "refused") return a;
  return { ...a, gratuity: to(a.gratuity), leavePay: to(a.leavePay),
    total: to(a.total) };
}

export function fromWirePayslip(w: Payslip): AppPayslip {
  return {
    ...w,
    gross: from(w.gross),
    net: from(w.net),
    salaryNet: from(w.salaryNet),
    reimbursementTotal: from(w.reimbursementTotal),
    reimbursements: w.reimbursements.map((r) => ({ ...r,
      amount: from(r.amount) })),
    lines: w.lines.map((l) => ({ ...l, amount: from(l.amount) })),
    settlement: w.settlement === null ? null
      : fromWireSettlement(w.settlement),
  };
}

export function toWirePayslip(a: AppPayslip): Payslip {
  return {
    ...a,
    gross: to(a.gross),
    net: to(a.net),
    salaryNet: to(a.salaryNet),
    reimbursementTotal: to(a.reimbursementTotal),
    reimbursements: a.reimbursements.map((r) => ({ ...r,
      amount: to(r.amount) })),
    lines: a.lines.map((l) => ({ ...l, amount: to(l.amount) })),
    settlement: a.settlement === null ? null
      : toWireSettlement(a.settlement),
  };
}

function toWireEntry(e: AppPayRunEntry): PayRunEntry {
  const out: PayRunEntry = { employeeId: e.employeeId };
  if (e.componentOverrides !== undefined) {
    out.componentOverrides = e.componentOverrides
      .map((o) => ({ code: o.code, amount: to(o.amount) }));
  }
  if (e.oneOffs !== undefined) {
    out.oneOffs = e.oneOffs.map((o) => ({ ...o, amount: to(o.amount) }));
  }
  if (e.unusedLeaveDays !== undefined) {
    out.unusedLeaveDays = e.unusedLeaveDays;
  }
  if (e.serviceUnpaidLeaveDays !== undefined) {
    out.serviceUnpaidLeaveDays = e.serviceUnpaidLeaveDays;
  }
  return out;
}

export function toWirePayRunCreate(a: AppPayRunCreate): PayRunCreate {
  return { period: a.period, entries: a.entries.map(toWireEntry) };
}

function fromWireEntry(e: PayRunEntry): AppPayRunEntry {
  const out: AppPayRunEntry = { employeeId: e.employeeId };
  if (e.componentOverrides !== undefined) {
    out.componentOverrides = e.componentOverrides
      .map((o) => ({ code: o.code, amount: from(o.amount) }));
  }
  if (e.oneOffs !== undefined) {
    out.oneOffs = e.oneOffs.map((o) => ({ ...o, amount: from(o.amount) }));
  }
  if (e.unusedLeaveDays !== undefined) {
    out.unusedLeaveDays = e.unusedLeaveDays;
  }
  if (e.serviceUnpaidLeaveDays !== undefined) {
    out.serviceUnpaidLeaveDays = e.serviceUnpaidLeaveDays;
  }
  return out;
}

export function fromWirePayRunCreate(w: PayRunCreate): AppPayRunCreate {
  return { period: w.period, entries: w.entries.map(fromWireEntry) };
}

export type AppPayCorrectionLine = Money<PayCorrectionLine, "amount">;
export type AppPayCorrectionEffect = Money<PayCorrectionEffect, "amount">;
export type AppPayCorrection = Omit<Money<PayCorrection,
  "totalOwedToPeople" | "totalOwedBack">, "lines" | "effects"> & {
  lines: AppPayCorrectionLine[];
  effects: AppPayCorrectionEffect[];
};
export type AppPayCorrectionCreate = {
  reason: string;
  lines: (Omit<NonNullable<PayCorrectionCreate["lines"]>[number],
    "amount"> & { amount: Fils })[];
};

export const fromWirePayCorrection = (w: PayCorrection): AppPayCorrection =>
  ({ ...w, totalOwedToPeople: from(w.totalOwedToPeople),
    totalOwedBack: from(w.totalOwedBack),
    lines: w.lines.map((l) => ({ ...l, amount: from(l.amount) })),
    effects: w.effects.map((e) => ({ ...e, amount: from(e.amount) })) });

export const toWirePayCorrectionCreate =
  (a: AppPayCorrectionCreate): PayCorrectionCreate =>
    ({ reason: a.reason,
      lines: a.lines.map((l) => ({ ...l, amount: to(l.amount) })) });

/** The distance band helpers (never metres) for the clock geofence. */
export { distanceBand } from "@payroll/contract";
/** The one in-fence rule and its helpers (Ruling B). */
export {
  EARTH_RADIUS_M,
  insideFence,
  metresBetween,
  nearestSite,
  type FencePoint,
  type FenceReading,
  type FenceSite,
} from "@payroll/contract";
export type { DistanceBand } from "@payroll/contract";
