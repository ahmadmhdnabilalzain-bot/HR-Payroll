/**
 * View types: everything the screens read. Plain, serialisable data
 * (money as a decimal string of fils, dates as ISO text), so the
 * offline cache can store any of it as JSON. No class instances.
 */

export type Locale = "en" | "ar";

/** Text in both languages; the screen picks one. */
export interface Bi { en: string; ar: string }

export type RoleId = "employee" | "manager" | "hr" | "gm";

export interface Person {
  id: string;
  name: Bi;
  title: Bi;
  role: RoleId;
  /** The seat in words, e.g. "Team manager". */
  roleWord: Bi;
}

/** The jobs on the Home grid. A role sees only its own list. */
export type JobId =
  | "today" | "leave" | "payslips" | "requests" | "announcements"
  | "messages" | "tasks" | "sign" | "papers"
  | "approvals" | "away" | "team"
  | "waiting" | "expiries";

export interface HomeJob {
  id: JobId;
  /** A count to show on the tile (null: none). Never money. */
  badge: number | null;
}

export interface HomeView {
  person: Person;
  jobs: HomeJob[];
}

export type ClockKind = "in" | "break-start" | "break-end" | "out";
export type ClockPhase = "not-in" | "working" | "on-break" | "done";

export interface ClockEventView { kind: ClockKind; minute: number }

export interface TodayView {
  date: string;
  phase: ClockPhase;
  events: ClockEventView[];
  /** Kinds allowed next, from the time-client rules. */
  next: ClockKind[];
  workedMinutes: number;
  /** The roster shift for the day; null on a rest day or when none. */
  shift: ShiftView | null;
}

/** Today's shift as the roster has it (minutes from midnight). */
export interface ShiftView {
  /** The roster's shift id; the phone names known shifts in its catalogue. */
  id: string;
  /** The roster's own English name, used only if the id is unknown. */
  label: string;
  start: number;
  end: number;
  breakMinutes: number;
}

export interface LeaveBalanceView {
  typeId: string;
  label: Bi;
  availableDays: number;
  pendingDays: number;
  takenDays: number;
}

export type RequestStatus = "pending" | "approved" | "rejected";

export interface MyRequestView {
  id: string;
  kind: "leave" | "expense" | "letter" | "other";
  title: Bi;
  detail: Bi;
  date: string;
  status: RequestStatus;
}

export interface LeaveRequestInput {
  typeId: string;
  startDate: string;
  endDate: string;
}

export interface PayslipSummary {
  id: string;
  month: string;
  /** Net pay, fils as a decimal string. */
  netFils: string;
  status: "paid" | "held";
}

export interface PayslipLine {
  id: string;
  label: Bi;
  kind: "earning" | "deduction" | "total";
  /** Fils as a decimal string; deductions are positive numbers. */
  fils: string;
}

/** One step of "Why this number": inputs, rule and source in words. */
export interface ExplainStep {
  lineId: string;
  title: Bi;
  text: Bi;
  source: string | null;
}

export interface PayslipDetail extends PayslipSummary {
  employer: Bi;
  lines: PayslipLine[];
  explain: ExplainStep[];
}

export interface AnnouncementView {
  id: string;
  title: Bi;
  body: Bi;
  postedOn: string;
  pinned: boolean;
}

export interface MessageView {
  id: string;
  from: Bi;
  text: Bi;
  at: string;
}

export interface TaskView {
  id: string;
  title: Bi;
  detail: Bi;
  dueOn: string | null;
  overdue: boolean;
  /** The web item page this opens, as a path ("tasks/t-1"). */
  webPath: string;
}

export interface SignDocView {
  id: string;
  title: Bi;
  signed: boolean;
}

export interface PaperView {
  id: string;
  kind: Bi;
  number: string;
  expiresOn: string;
  daysLeft: number;
  state: "valid" | "expiring" | "expired";
}

export interface ApprovalView {
  id: string;
  kind: "leave" | "expense" | "pay-run";
  title: Bi;
  who: Bi;
  requestedOn: string;
  /** Fils as a decimal string, or null when no amount applies. */
  amountFils: string | null;
  webPath: string;
}

export type Decision = "approve" | "decline";

export interface AwayView {
  employeeId: string;
  name: Bi;
  from: string;
  to: string;
  reason: Bi;
}

export interface TeamTodayRowView {
  employeeId: string;
  name: Bi;
  title: Bi;
  status: "present" | "leave" | "absent" | "no-record";
  since: string | null;
}

export interface WaitingView {
  id: string;
  type: Bi;
  title: Bi;
  dueOn: string;
  sla: "overdue" | "due-today" | "on-time";
  webPath: string;
}

export interface ExpiryView {
  id: string;
  who: Bi;
  kind: Bi;
  expiresOn: string;
  daysLeft: number;
  bucket: "expired" | "30" | "60" | "90";
}
