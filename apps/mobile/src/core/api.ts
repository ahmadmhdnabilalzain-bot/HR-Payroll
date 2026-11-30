import type {
  AnnouncementView, ApprovalView, AwayView, ClockKind, Decision,
  ExpiryView, HomeView, LeaveBalanceView, LeaveRequestInput,
  MessageView, MyRequestView, PaperView, PayslipDetail, PayslipSummary,
  Person, SignDocView, TaskView, TeamTodayRowView, TodayView,
  WaitingView,
} from "./views";

/**
 * The data layer the screens talk to. The MOCK client
 * (core/mock/mock-api.ts) implements it from the fictional demo
 * company; a real client over the HTTP routes of packages/contract
 * implements the same interface later. Every method may reject with
 * an ApiError; screens fall back to the cache (core/cache.ts).
 */
export interface MobileApi {
  people(): Promise<Person[]>;
  home(personId: string): Promise<HomeView>;

  today(personId: string): Promise<TodayView>;
  /** Minute of day comes from the injectable clock, never here. */
  punch(personId: string, kind: ClockKind, minute: number)
    : Promise<TodayView>;

  leaveBalances(personId: string): Promise<LeaveBalanceView[]>;
  requestLeave(personId: string, input: LeaveRequestInput)
    : Promise<MyRequestView>;
  myRequests(personId: string): Promise<MyRequestView[]>;

  payslips(personId: string): Promise<PayslipSummary[]>;
  payslip(personId: string, id: string): Promise<PayslipDetail>;

  announcements(personId: string): Promise<AnnouncementView[]>;
  messages(personId: string): Promise<MessageView[]>;
  tasks(personId: string): Promise<TaskView[]>;
  documentsToSign(personId: string): Promise<SignDocView[]>;
  papers(personId: string): Promise<PaperView[]>;

  approvals(personId: string): Promise<ApprovalView[]>;
  decide(personId: string, id: string, d: Decision): Promise<void>;
  whoIsAway(personId: string): Promise<AwayView[]>;
  teamToday(personId: string): Promise<TeamTodayRowView[]>;

  waiting(personId: string): Promise<WaitingView[]>;
  expiries(personId: string): Promise<ExpiryView[]>;
}

export type ApiErrorCode =
  | "OFFLINE" | "NOT_FOUND" | "NOT_ALLOWED" | "INVALID";

/** A loud, specific failure: a stable code and the offending value. */
export class ApiError extends Error {
  constructor(readonly code: ApiErrorCode, readonly detail: string) {
    super(`${code}: ${detail}`);
    this.name = "ApiError";
  }
}
