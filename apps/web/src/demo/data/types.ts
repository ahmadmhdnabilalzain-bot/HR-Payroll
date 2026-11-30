import type { Fils } from "@payroll/engine";
import type { PapersData } from "./papers-types";
import type { MovesData } from "./moves-types";
import type { HomeData } from "./home-types";
import type { PeopleData } from "./people-types";
import type { SafetyData } from "./safety-types";
import type { RequestsData } from "./requests-types";
import type { ClockData } from "./clock-types";
import type { FilesData } from "./files-types";
import type { FinishData } from "./finish-types";
import type { MoreData } from "./more-types";
import type { PoliciesData } from "./policies-types";
import type { SigningData } from "./signing-types";
import type { ItData } from "./it-types";
import type { FleetData } from "./fleet-types";
import type { RecruitingData } from "./recruiting-types";
import type { GradesData } from "./grades-types";
import type { MessagesData } from "./messages-types";
import type { VerifyData } from "./verify-types";
import type { ExpiryData } from "./expiry-types";
import type { ProData } from "./pro-types";
import type { ChecksData } from "./checks-types";
import type { HiringData } from "./hiring-types";
import type { EsignData } from "./esign-types";
import type { TalentData } from "./talent-types";
import type { TeamData } from "./team-types";
import type { BoardData } from "./board-types";
import type { ReconData } from "./recon-types";
import type { AppraisalData } from "./appraisal-types";
import type { ShiftsData } from "./shifts-types";
import type { OkrData } from "./okr-types";
import type { WorkforceData } from "./intel-workforce-types";
import type { GovernanceData } from "./governance-types";
import type { IntelOpsData } from "./intel-ops-types";

/**
 * What the screens read: a thin view over `@payroll/demo-data`, built
 * in adapter.ts (the only file that imports the package). Text for
 * people comes in both languages; while the package's Arabic is
 * missing or unreviewed the English is used and Arabic stays hidden.
 */
export interface Localized {
  en: string;
  ar: string;
}

export interface Headline {
  /** `YYYY-MM`, the month being paid. */
  runMonth: string;
  netTotalFils: Fils;
  /** Shown on the net figure itself: what it does not include. */
  netNote: Localized;
  grossTotalFils: Fils;
  deductionsFils: Fils;
  employerCostFils: Fils;
  /** What the salary file pays, and the net held out of it. */
  sifTotalFils: Fils;
  heldNetFils: Fils;
  /** People on this run's payroll (31) and in the salary file. */
  headcount: number;
  /** Employed on the demo's today (30): the leaver is not counted. */
  activeToday: number;
  sifPeople: number;
  issuesOpen: number;
  needsConfirmation: number;
  approvalsPending: number;
}

export interface DepartmentRow {
  id: string;
  name: Localized;
  headcount: number;
  costFils: Fils;
}

/** issue: fix before approving (counted); needs-confirmation: client
 * setup to confirm; note: context only (shown once, quietly). */
export type IssueKind = "issue" | "needs-confirmation" | "note";
export type Severity = "error" | "warning" | "info";

/** The real next step the package allows; never a one-click vanish. */
export type FixKind = "enter-iban" | "review" | "renew-document" |
  "confirm-pension";

export interface Issue {
  id: string;
  code: string;
  kind: IssueKind;
  severity: Severity;
  employeeId: string | null;
  subjectId: string | null;
  fixKind: FixKind;
  /** Short, sentence case, from the data package. */
  title: Localized;
  /** One plain sentence: no codes, raw dates or citations. */
  reason: Localized;
  suggestedFix: Localized;
}

export interface Employee {
  id: string;
  name: Localized;
  department: Localized;
  role: Localized;
}

/** "access": a step of an access or role-change request, decided
 * through the requests store (demo/access-chain.ts).
 * "overtime": a crew's overtime asked for in advance; it is decided
 * through the Time store (time-decide), the others through `decided`. */
export type ApprovalKind = "leave" | "pay-run" | "expense" | "overtime" |
  "access";

export interface Approval {
  id: string;
  kind: ApprovalKind;
  employeeId: string | null;
  title: Localized;
  requestedOn: string;
  amountFils: Fils | null;
  makerId: string;
  checkerId: string;
  /** The record decided (a claim, a leave request, a crew booking),
   * when the data names one. */
  subjectId?: string | undefined;
}

export interface DocumentExpiry {
  id: string;
  employeeId: string;
  kind: Localized;
  expiresOn: string;
  daysLeft: number;
}

/** Dates of the pay month; sample dates, labelled so on screen. */
export interface PayCalendar {
  asOf: string;
  cutOff: string;
  approveBy: string;
  sifDue: string;
  payday: string;
}

/** Where the figures come from, shown on demand next to them. */
export interface Basis {
  ruleSet: Localized;
  pension: Localized;
}

/** The maker and checker of this pay run (never the same person). */
export interface RunPeople {
  makerId: string;
  checkerId: string;
  /** The Finance step beside them: who checked, and the times. */
  financeId: string;
  makerAt: string;
  financeAt: string;
}

/** One state of the demo company, as the screens read it. */
export interface DemoData {
  companyName: Localized;
  /** False until a native speaker has read the package's Arabic. */
  arReviewed: boolean;
  headline(): Headline;
  departments(): DepartmentRow[];
  issues(): Issue[];
  /** Employees whose pay is held out of the salary file (no IBAN). */
  heldIds(): string[];
  /** Employees whose IBAN fails its check digits (the bank would
   * reject the payment). */
  badIbanIds(): string[];
  approvalsInbox(): Approval[];
  /** Crew overtime waiting for the asker's approver (kind "overtime"). */
  crewApprovals(): Approval[];
  employee(employeeId: string): Employee;
  employees(): Employee[];
  documents(): DocumentExpiry[];
  payCalendar(): PayCalendar;
  basis(): Basis;
  runPeople(): RunPeople;
  /** People and Time off (people-types.ts). */
  people: PeopleData;
  /** Letters, staff requests, visa cases, warnings (papers-types). */
  papers: PapersData;
  /** Team and growth (team-types.ts). */
  team: TeamData;
  /** Skills, training and surveys (talent-types.ts). */
  talent: TalentData;
  /** Cover, incidents, ILOE and policies (safety-types.ts). */
  safety: SafetyData;
  /** Profile changes, travel, help desk, access (requests-types.ts). */
  requests: RequestsData;
  /** Exit interviews, signatures, files, leave pay (files-types.ts). */
  files: FilesData;
  /** Attendance logging: sites, policy, reasons, shift (clock-types.ts). */
  clock: ClockData;
  /** Hiring, joining and leaving (moves-types.ts). */
  moves: MovesData;
  /** Home and Me: tasks, notices, the IT view (home-types.ts). */
  home: HomeData;
  /** New employee, claims, cover (more-types.ts). */
  more: MoreData;
  /** Verifiable letters and document intake (verify-types.ts). */
  verify: VerifyData;
  /** bb6: one expiry feed, government letters, Waiting on HR. */
  expiry: ExpiryData;
  /** The PRO desk: directory, required documents, case steps. */
  pro: ProData;
  /** Comp-off, grants, incident reports (finish-types.ts). */
  finish: FinishData;
  /** Electronic signing (esign-types.ts). */
  esign: EsignData;
  /** Anomaly checks and report templates. */
  checks: ChecksData;
  /** Hiring budget (positions) and hiring requests. */
  hiring: HiringData;
  /** Deeper recruiting (recruiting-types.ts). */
  recruiting: RecruitingData;
  /** The policy library and cited answers (policies-types.ts). */
  policies: PoliciesData;
  /** Who signs what, request templates, the requester's record. */
  signing: SigningData;
  /** IT requests: models, stock seed, team, equipment held. */
  it: ItData;
  /** Fleet: cars, assignments, licences, fines, charges, costs. */
  fleet: FleetData;
  /** The Home priority board (board-types.ts). */
  board: BoardData;
  /** Grades, reporting lines, role profiles, KPIs (grades-types.ts). */
  grades: GradesData;
  /** Seeded chats and announcements (messages-types.ts). */
  messages: MessagesData;
  /** Bank reconciliation: statements and matching. */
  recon: ReconData;
  /** Appraisal cycles, reviews and goals (appraisal-types.ts). */
  appraisal: AppraisalData;
  /** Shifts, rosters and branch pay (shifts-types.ts). */
  shifts: ShiftsData;
  /** Objectives and key results (okr-types.ts). */
  okr: OkrData;
  /** Workforce intelligence: people seed, leave accrual. */
  workforce: WorkforceData;
  /** Intelligence and governance (governance-types.ts). */
  governance: GovernanceData;
  /** Intelligence and operations pack's own datasets. */
  intelOps: IntelOpsData;
}

export type IbanAttempt = { ok: true } | { ok: false; reason: Localized };

/**
 * The demo's data source. `at(ibans)` is the company after the IBANs
 * entered so far (the real salary-file check re-run each time, in the
 * package's applyIbanFix); `tryIban` says whether one more would pass.
 */
export interface DemoSource {
  at(ibans: Readonly<Record<string, string>>): DemoData;
  tryIban(ibans: Readonly<Record<string, string>>, employeeId: string,
    iban: string): IbanAttempt;
  /** The IBAN printed on the employee's (fictional) bank letter. */
  bankLetterIban(employeeId: string): string;
}
