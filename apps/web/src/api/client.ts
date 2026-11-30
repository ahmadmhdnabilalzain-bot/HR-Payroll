import type {
  AppEmployee,
  AppPayRun,
  AppPayRunCreate,
  AppPayslip,
  AppSifFile,
  AttendanceQuery,
  AttendanceRecord,
  AuditEvent,
  AuditVerifyResult,
  BankDetails,
  Company,
  CompanyUpdate,
  CompanyUser,
  Department,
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
  MfaEnrolResponse,
  Role,
  WpsRouteUpdate,
} from "./contract";
import type { PayCorrectionsClient } from "./groups/pay-corrections";

export type LeaveListQuery = {
  employeeId?: string;
  status?: LeaveRequest["status"];
  /** Requests starting in this calendar year. */
  year?: number;
};

/** A member as the users list returns it (contract `CompanyUser`). */
export type UserRow = CompanyUser;

export type AuditPage = { events: AuditEvent[]; nextBefore: number | null };

/** Every server call. Each method maps to one ROUTES entry. */
export interface ApiClient extends PayCorrectionsClient {
  login(r: LoginRequest): Promise<LoginResponse>;
  logout(): Promise<void>;
  me(): Promise<Me>;
  /** Both need the current password (Plan 3). */
  mfaEnrol(password: string): Promise<MfaEnrolResponse>;
  mfaConfirm(code: string, password: string): Promise<Me>;
  getCompany(): Promise<Company>;
  updateCompany(u: CompanyUpdate): Promise<Company>;
  /**
   * The owner's choice of the file route (`PUT /v1/company/wps-route`;
   * owner with an MFA session). It writes a config version and the
   * profile together. A run's file made under the old route is replaced
   * by the next file made for it, and the answer to that says whether
   * the old one had been downloaded.
   */
  setWpsRoute(route: WpsRouteUpdate["route"]): Promise<Company>;
  listDepartments(): Promise<Department[]>;
  listEmployees(): Promise<AppEmployee[]>;
  getEmployee(id: string): Promise<AppEmployee>;
  revealBank(id: string): Promise<BankDetails>;
  listLeaveTypes(): Promise<LeaveType[]>;
  listLeaveRequests(q?: LeaveListQuery): Promise<LeaveRequest[]>;
  createLeaveRequest(r: LeaveRequestCreate): Promise<LeaveRequest>;
  approveLeave(id: string, d: LeaveDecision): Promise<LeaveRequest>;
  rejectLeave(id: string, d: LeaveDecision): Promise<LeaveRequest>;
  cancelLeave(id: string): Promise<LeaveRequest>;
  listLeaveBalances(employeeId: string, year: number):
    Promise<LeaveBalance[]>;
  listAttendance(q: AttendanceQuery): Promise<AttendanceRecord[]>;
  listPayRuns(): Promise<AppPayRun[]>;
  getPayRun(id: string): Promise<AppPayRun>;
  createPayRun(body: AppPayRunCreate, idempotencyKey: string):
    Promise<AppPayRun>;
  approvePayRun(id: string): Promise<AppPayRun>;
  voidPayRun(id: string): Promise<AppPayRun>;
  listPayslips(runId: string): Promise<AppPayslip[]>;
  getPayslip(id: string): Promise<AppPayslip>;
  createSif(runId: string): Promise<AppSifFile>;
  getSifFile(id: string): Promise<AppSifFile>;
  downloadSif(id: string): Promise<string>;
  listAuditEvents(q?: { before?: number; limit?: number }):
    Promise<AuditPage>;
  verifyAudit(): Promise<AuditVerifyResult>;
  listUsers(): Promise<UserRow[]>;
  inviteUser(r: InviteRequest): Promise<InviteResponse>;
  /** Owner with an MFA session; the last owner cannot be demoted. */
  changeUserRole(userId: string, role: Role): Promise<UserRow>;
}

export type ApiMethod = keyof ApiClient;

/** Where the token and company id come from (the session). */
export interface AuthSource {
  token(): string | null;
  companyId(): string | null;
}
