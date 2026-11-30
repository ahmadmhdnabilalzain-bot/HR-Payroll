import type { Seat } from "@payroll/ai";

/**
 * The narrow, typed readers the tools use. The backend returns what the
 * data holds; WHO may see it is decided in policy.ts, in one place.
 * Money is `bigint` fils (never a float).
 */
export interface PersonRecord {
  id: string;
  number: string;
  name: { en: string; ar: string | null };
  department: string;
  job: string;
  email: string;
  location: string;
  nationality: string;
  joiningDate: string;
  /** Who decides this person's requests (their reports-to). */
  approverId: string;
}

export interface LeaveBalanceRecord {
  year: number;
  accruedDays: number;
  takenDays: number;
  pendingDays: number;
  availableDays: number;
}

export interface PayslipLineRecord {
  id: string;
  group: "earning" | "deduction";
  label: string;
  fils: bigint;
  /** The rule behind the line, plain sentences. */
  rule: string[];
}

export interface PayslipRecord {
  month: string;
  lines: PayslipLineRecord[];
  grossFils: bigint;
  deductionsFils: bigint;
  netFils: bigint;
}

export interface ApprovalRecord {
  id: string;
  kind: "leave" | "pay-run" | "expense";
  title: string;
  requestedOn: string;
  /** The person the request is about, or null (the pay run). */
  employeeId: string | null;
  amountFils: bigint | null;
}

export interface ReportEntry {
  id: string;
  label: { en: string; ar: string };
  route: string;
  roles: Seat[];
  /** Extra words, in short pieces (the file keeps lines short). */
  keywords?: string[];
}

export interface McpBackend {
  /** The date the data is as of (ISO). */
  asOf(): string;
  people(): readonly PersonRecord[];
  leaveBalance(personId: string): LeaveBalanceRecord | null;
  /** The person's latest payslip. */
  payslip(personId: string): PayslipRecord | null;
  /** Requests waiting for this checker. */
  approvals(checkerId: string): readonly ApprovalRecord[];
  reports(): readonly ReportEntry[];
}
