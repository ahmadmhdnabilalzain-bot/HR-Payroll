import {
  createContext,
  useContext,
  useCallback,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import type { DemoData, DemoSource } from "./data/types";
import { seatHolders } from "./seats";
import { otherStaff, readSignedIn, withMe } from "./sign-in";
import type { GrantId } from "../nav/seats";
import {
  CLOCK_INITIAL,
  reduceClock,
  type ClockAction,
  type ClockSlice,
} from "./clock-state";
import {
  reduceTime,
  TIME_INITIAL,
  type TimeAction,
  type TimeSlice,
} from "./time-state";
import {
  reduceTeam,
  TEAM_INITIAL,
  type TeamAction,
  type TeamSlice,
} from "./team-state";
import {
  MOVES_INITIAL,
  reduceMoves,
  type MovesAction,
  type MovesSlice,
} from "./moves-state";
import {
  LEAVE_INITIAL,
  reduceLeave,
  type LeaveAction,
  type LeaveSlice,
} from "./leave-state";
import {
  reduceRules,
  RULES_INITIAL,
  type RulesAction,
  type RulesSlice,
} from "../setup/rules/state";
import {
  ACCESS_INITIAL,
  reduceAccess,
  type AccessAction,
  type AccessSlice,
} from "../setup/access/state";
import {
  AUDITOR_INITIAL,
  reduceAuditor,
  type AuditorAction,
  type AuditorSlice,
} from "../setup/auditor/state";
import {
  PAPERS_INITIAL,
  reducePapers,
  type PapersAction,
  type PapersSlice,
} from "./papers-state";
import {
  EID_INITIAL,
  reduceEid,
  type EidAction,
  type EidSlice,
} from "./eid-state";
import {
  REFERRAL_INITIAL,
  reduceReferral,
  type ReferralAction,
  type ReferralSlice,
} from "./referral-state";
import {
  reduceSandbox,
  SANDBOX_INITIAL,
  type SandboxAction,
  type SandboxSlice,
} from "./sandbox-state";
import {
  PLANNING_INITIAL,
  reducePlanning,
  type PlanningAction,
  type PlanningSlice,
} from "./planning-state";
import {
  CHECKS_INITIAL,
  reduceChecks,
  type ChecksAction,
  type ChecksSlice,
} from "./checks-state";
import {
  HIRING_INITIAL,
  reduceHiringMoves,
  type HiringAction,
  type HiringSlice,
} from "./hiring-state";
import {
  reduceSafety,
  SAFETY_INITIAL,
  type SafetyAction,
  type SafetySlice,
} from "./safety-state";
import {
  REQUESTS_INITIAL,
  reduceRequests,
  type RequestsAction,
  type RequestsSlice,
} from "./requests-state";
import {
  FILES_INITIAL,
  reduceFiles,
  type FilesOp,
  type FilesSlice,
} from "./files-state";
import {
  CONNECT_INITIAL,
  reduceConnect,
  type ConnectAction,
  type ConnectSlice,
} from "../setup/more/state";
import {
  PRIVACY_INITIAL,
  reducePrivacy,
  type PrivacyAction,
  type PrivacySlice,
} from "../setup/privacy/state";
import {
  PRIOR_INITIAL,
  reducePrior,
  type PriorAction,
  type PriorSlice,
} from "../pay/more/state";
import {
  FINISH_INITIAL,
  reduceFinish,
  type FinishAction,
  type FinishSlice,
} from "./finish-state";
import {
  MORE_INITIAL,
  reduceMore,
  type MoreAction,
  type MoreSlice,
} from "./more-state";
import {
  reduceVerify,
  VERIFY_INITIAL,
  type VerifyAction,
  type VerifySlice,
} from "./verify-state";
import {
  PAY_INITIAL,
  reducePay,
  type PayAction,
  type PaySlice,
} from "../pay/pay-state";
import {
  AUDIT_INITIAL,
  reduceAudit,
  type AuditAction,
  type AuditSlice,
} from "./audit-state";
import { auditFor } from "./audit-actions";
import {
  HOLD_INITIAL,
  reduceHolds,
  type HoldAction,
  type HoldSlice,
} from "../pay/gate/hold-state";
import {
  RULE_CHANGE_INITIAL,
  reduceRuleChange,
  type RuleChangeAction,
  type RuleChangeSlice,
} from "../setup/rule-change/state";
import {
  BONUS_INITIAL,
  reduceBonus,
  type BonusAction,
  type BonusSlice,
} from "./bonus-state";
import {
  COMMISSION_INITIAL,
  reduceCommission,
  type CommissionAction,
  type CommissionSlice,
} from "./commission-state";
import {
  POLICIES_INITIAL,
  reducePolicies,
  type PoliciesAction,
  type PoliciesSlice,
} from "./policies-state";
import {
  ASKS_INITIAL,
  reduceAsks,
  type AsksAction,
  type AsksSlice,
} from "./asks-state";
import {
  MESSAGES_INITIAL,
  reduceMessages,
  type MessagesAction,
  type MessagesSlice,
} from "./messages-state";
import {
  ESIGN_INITIAL,
  reduceEsign,
  type EsignAction,
  type EsignSlice,
} from "./esign-state";
import {
  IT_INITIAL,
  reduceIt,
  type ItAction,
  type ItSlice,
} from "./it-state";
import {
  FLEET_INITIAL,
  reduceFleet,
  type FleetAction,
  type FleetSlice,
} from "./fleet-state";
import {
  reduceTasks,
  TASKS_INITIAL,
  type TasksAction,
  type TasksSlice,
} from "./tasks-state";
import {
  EXPIRY_INITIAL,
  reduceExpiry,
  type ExpiryAction,
  type ExpirySlice,
} from "./expiry-state";
import {
  PRO_INITIAL,
  reducePro,
  type ProAction,
  type ProSlice,
} from "./pro-state";

import {
  SHIFTS_INITIAL,
  reduceShifts,
  type ShiftsAction,
  type ShiftsSlice,
} from "./shifts-state";

import {
  RECON_INITIAL,
  reduceRecon,
  type ReconAction,
  type ReconSlice,
} from "./recon-state";
import {
  REC_INITIAL,
  reduceRec,
  type RecAction,
  type RecSlice,
} from "./recruiting-state";

import {
  APPRAISAL_INITIAL,
  reduceAppraisal,
  type AppraisalAction,
  type AppraisalSlice,
} from "./appraisal-state";
import {
  DOCS_INITIAL,
  reduceDocs,
  type DocAction,
  type DocsSlice,
} from "../docs/docs-state";
import {
  DOCREAD_INITIAL,
  reduceDocread,
  type DocreadAction,
  type DocreadSlice,
} from "../docread/docread-state";
import {
  OKR_INITIAL,
  reduceOkr,
  type OkrAction,
  type OkrSlice,
} from "./okr-state";
import {
  INTEL_INITIAL,
  reduceIntel,
  type IntelAction,
  type IntelSlice,
} from "./intel-state";
import {
  GOV_INITIAL,
  reduceGov,
  type GovAction,
  type GovSlice,
} from "../intel/governance/log";
import {
  OPS_INITIAL,
  reduceOps,
  type OpsAction,
  type OpsSlice,
} from "./intel-ops-state";
import {
  IP_INITIAL,
  reduceIp,
  type IpAction,
  type IpSlice,
} from "./intel-pay-state";

/** manager and employee: the team view and the self view; it: the IT
 * manager (access, connections, the audit chain; no company pay). */
export type Role = "hr" | "gm" | "manager" | "employee" | "it";
/** "s": a section's own page of areas (`#/s/people`, the phone tab);
 * "me": the employee's own pages (payslips, documents, leave...). */
export type Section = "home" | "pay-run" | "people" | "time-off" |
  "reports" | "setup" | "s" | "me" | "item" | "messages" | "it" | "pro" |
  "doc" | "fleet" | "okr" | "intel" | "intel-pay" | "docread";

export type Verdict = "approve" | "decline";

/** How a non-IBAN issue was settled; IBANs settle through the check. */
export type Resolution = "reviewed" | "renewal";

/** Time off requests made in the demo: LeaveSlice (leave-state.ts). */
export interface DemoState
  extends LeaveSlice, RulesSlice, AccessSlice, TimeSlice, PapersSlice,
    TeamSlice, MovesSlice, PaySlice, SafetySlice, RequestsSlice,
    EidSlice, FilesSlice, ConnectSlice, PriorSlice, HoldSlice, MoreSlice,
    AuditSlice, PrivacySlice, VerifySlice, RuleChangeSlice, PlanningSlice,
    SandboxSlice, ReferralSlice, AuditorSlice, FinishSlice, EsignSlice,
    BonusSlice, CommissionSlice, ChecksSlice, HiringSlice,
    PoliciesSlice, AsksSlice, TasksSlice, MessagesSlice,
    ExpirySlice, ReconSlice, ItSlice, ProSlice, AppraisalSlice, ShiftsSlice,
    DocsSlice, FleetSlice, RecSlice, OkrSlice, ClockSlice,
    IntelSlice, GovSlice, OpsSlice, IpSlice, DocreadSlice {
  role: Role;
  /** Someone picked a person on the sign-in screen (demo/sign-in.ts). */
  signedIn: boolean;
  /** One of the other staff, signed in as the employee; else null. */
  meId: string | null;
  /** Grants held on the seat (nav/seats.ts); none for the personas. */
  seatGrants: readonly GrantId[];
  /** The chairman's read-only board (demo/sign-in.ts CHAIRMAN). */
  readOnly: boolean;
  hideAmounts: boolean;
  /** Employee id to the IBAN a person entered (re-checked live). */
  ibans: Record<string, string>;
  resolved: Record<string, Resolution>;
  /** Approval id to the decision recorded for it. */
  decided: Record<string, Verdict>;
  /** Issue id to open and focus (from the palette or primary action). */
  focusIssue: string | null;
  sourcesOpen: boolean;
  /** Home tasks marked done in the demo (task ids). */
  tasksDone: string[];
  /** Notifications marked read in the demo (notification ids). */
  notesRead: string[];
}

export type Action =
  | { type: "role"; role: Role }
  | { type: "sign-in"; role: Role; meId: string | null;
    readOnly?: boolean; grants?: readonly GrantId[] }
  | { type: "sign-out" }
  | { type: "toggle-amounts" }
  | { type: "iban"; employeeId: string; value: string }
  | { type: "unset-iban"; employeeId: string }
  | { type: "resolve"; id: string; how: Resolution }
  | { type: "reopen"; id: string }
  | { type: "decide"; id: string; verdict: Verdict }
  | { type: "undecide"; id: string }
  | { type: "focus-issue"; id: string | null }
  | { type: "sources"; open: boolean }
  | LeaveAction
  | RulesAction
  | AccessAction
  | TimeAction
  | PapersAction
  | TeamAction
  | MovesAction
  | PayAction
  | SafetyAction
  | EidAction
  | RequestsAction
  | { type: "files"; op: FilesOp }
  | ConnectAction
  | PrivacyAction
  | PriorAction
  | HoldAction
  | MoreAction
  | AuditAction
  | VerifyAction
  | RuleChangeAction
  | PlanningAction
  | ChecksAction
  | SandboxAction
  | ReferralAction
  | HiringAction
  | AuditorAction
  | FinishAction
  | EsignAction
  | BonusAction
  | CommissionAction
  | PoliciesAction
  | AsksAction
  | TasksAction
  | MessagesAction
  | ExpiryAction
  | ReconAction
  | ItAction
  | ProAction
  | AppraisalAction
  | ShiftsAction
  | DocAction
  | FleetAction
  | RecAction
  | OkrAction
  | IntelAction
  | GovAction
  | OpsAction
  | IpAction
  | DocreadAction
  | ClockAction
  | { type: "task-done"; id: string }
  | { type: "task-undone"; id: string }
  | { type: "notes-read"; ids: string[] }
  | { type: "notes-unread"; ids: string[] };

export const INITIAL: DemoState = {
  role: "hr", signedIn: false, meId: null, seatGrants: [], readOnly: false,
  hideAmounts: false, ibans: {},
  resolved: {}, decided: {},
  focusIssue: null, sourcesOpen: false, ...LEAVE_INITIAL, ...RULES_INITIAL,
  ...ACCESS_INITIAL, ...TIME_INITIAL, ...PAPERS_INITIAL, ...TEAM_INITIAL,
  ...MOVES_INITIAL, ...PAY_INITIAL, ...SAFETY_INITIAL, ...REQUESTS_INITIAL,
  ...FILES_INITIAL, ...EID_INITIAL,
  ...CONNECT_INITIAL, ...PRIOR_INITIAL,
  ...HOLD_INITIAL,
  ...MORE_INITIAL,
  ...AUDIT_INITIAL,
  ...PRIVACY_INITIAL,
  ...VERIFY_INITIAL,
  ...RULE_CHANGE_INITIAL,
  ...PLANNING_INITIAL,
  ...CHECKS_INITIAL,
  ...SANDBOX_INITIAL,
  ...REFERRAL_INITIAL,
  ...HIRING_INITIAL,
  ...AUDITOR_INITIAL,
  ...FINISH_INITIAL,
  ...ESIGN_INITIAL,
  ...BONUS_INITIAL,
  ...COMMISSION_INITIAL,
  ...POLICIES_INITIAL,
  ...ASKS_INITIAL,
  ...TASKS_INITIAL,
  ...MESSAGES_INITIAL,
  ...EXPIRY_INITIAL,
  ...RECON_INITIAL,
  ...IT_INITIAL,
  ...PRO_INITIAL,
  ...APPRAISAL_INITIAL,
  ...SHIFTS_INITIAL,
  ...DOCS_INITIAL,
  ...FLEET_INITIAL,
  ...REC_INITIAL,
  ...OKR_INITIAL,
  ...INTEL_INITIAL,
  ...GOV_INITIAL,
  ...OPS_INITIAL,
  ...IP_INITIAL,
  ...DOCREAD_INITIAL,
  ...CLOCK_INITIAL,
  tasksDone: [], notesRead: [],
};

function without<T>(r: Record<string, T>, key: string): Record<string, T> {
  const { [key]: _gone, ...rest } = r;
  return rest;
}

export function reduce(s: DemoState, a: Action): DemoState {
  switch (a.type) {
    case "role":
      return { ...s, role: a.role, meId: null, seatGrants: [],
        readOnly: false, eidShown: null };
    case "sign-in": return { ...s, role: a.role, meId: a.meId,
      seatGrants: a.grants ?? [], readOnly: a.readOnly === true,
      signedIn: true, eidShown: null };
    case "sign-out":
      return { ...s, signedIn: false, readOnly: false, eidShown: null };
    case "toggle-amounts": return { ...s, hideAmounts: !s.hideAmounts };
    case "iban":
      return { ...s, ibans: { ...s.ibans, [a.employeeId]: a.value } };
    case "unset-iban": return { ...s, ibans: without(s.ibans, a.employeeId) };
    case "resolve":
      return { ...s, resolved: { ...s.resolved, [a.id]: a.how } };
    case "reopen": return { ...s, resolved: without(s.resolved, a.id) };
    case "decide":
      return { ...s, decided: { ...s.decided, [a.id]: a.verdict } };
    case "undecide": return { ...s, decided: without(s.decided, a.id) };
    case "focus-issue": return { ...s, focusIssue: a.id };
    case "sources": return { ...s, sourcesOpen: a.open };
    case "request-leave":
    case "withdraw-leave":
    case "restore-leave": return reduceLeave(s, a);
    case "rule-edit":
    case "rule-undo": return reduceRules(s, a);
    case "access-keep":
    case "access-unkeep":
    case "access-signoff":
    case "access-unsign":
    case "key-revoke":
    case "key-restore":
    case "hook-resend":
    case "hook-unresend": return reduceAccess(s, a);
    case "time-decide":
    case "time-undo":
    case "punch-match":
    case "punch-unmatch": return reduceTime(s, a);
    case "paper-step":
    case "paper-undo":
    case "request-new":
    case "letter-new": return reducePapers(s, a);
    case "team-probation-send":
    case "team-probation-withdraw":
    case "team-probation-decide":
    case "team-probation-undo":
    case "team-remind":
    case "team-unremind": return reduceTeam(s, a);
    case "move-step":
    case "move-undo":
    case "ending-new":
    case "ending-undo":
    case "staff-move-new":
    case "staff-move-undo": return reduceMoves(s, a);
    case "files": return reduceFiles(s, a.op);
    case "verify-withdraw":
    case "verify-restore":
    case "verify-intake":
    case "verify-unintake": return reduceVerify(s, a);
    case "task-done": return s.tasksDone.includes(a.id) ? s
      : { ...s, tasksDone: [...s.tasksDone, a.id] };
    case "task-undone":
      return { ...s, tasksDone: s.tasksDone.filter((x) => x !== a.id) };
    case "notes-read":
      return { ...s, notesRead: [...new Set([...s.notesRead, ...a.ids])] };
    case "notes-unread": return { ...s,
      notesRead: s.notesRead.filter((x) => !a.ids.includes(x)) };
    case "safety-mark":
    case "safety-unmark": return reduceSafety(s, a);
    case "eid-show":
    case "eid-hide": return reduceEid(s, a);
    case "req-step":
    case "req-undo":
    case "req-new":
    case "req-new-undo":
    case "req-reply":
    case "req-reply-undo":
    case "appr-reset":
    case "appr-reset-undo":
    case "appr-split":
    case "appr-split-undo":
    case "req-chain-step":
    case "req-chain-undo": return reduceRequests(s, a);
    case "plan-set":
    case "plan-signoff":
    case "plan-unsign": return reducePlanning(s, a);
    case "check-mark":
    case "check-unmark":
    case "view-save":
    case "view-remove": return reduceChecks(s, a);
    case "sandbox-pick":
    case "sandbox-discard":
    case "sandbox-restore":
    case "sandbox-save":
    case "sandbox-unsave": return reduceSandbox(s, a);
    case "ref-mark":
    case "ref-unmark": return reduceReferral(s, a);
    case "hiring-raise":
    case "hiring-raise-undo":
    case "hiring-step":
    case "hiring-step-undo":
    case "hiring-message":
    case "hiring-message-undo":
    case "hiring-edit":
    case "hiring-edit-undo":
    case "budget-ask":
    case "budget-ask-undo":
    case "budget-decide":
    case "budget-undecide":
    case "hiring-draft-save":
    case "hiring-draft-clear": return reduceHiringMoves(s, a);
    case "more-hire":
    case "more-hire-withdraw":
    case "more-hire-restore":
    case "more-claim":
    case "more-claim-withdraw":
    case "more-claim-restore":
    case "more-fix":
    case "more-fix-withdraw":
    case "more-fix-restore":
    case "more-cover":
    case "more-cover-withdraw":
    case "more-cover-restore": return reduceMore(s, a);
    case "auditor-grant":
    case "auditor-ungrant":
    case "auditor-end-date":
    case "auditor-end-date-undo":
    case "auditor-end":
    case "auditor-reinstate":
    case "auditor-view": return reduceAuditor(s, a);
    case "finish-grant":
    case "finish-grant-withdraw":
    case "finish-grant-restore":
    case "finish-incident":
    case "finish-incident-withdraw":
    case "finish-incident-restore": return reduceFinish(s, a);
    case "pay-request":
    case "pay-withdraw":
    case "pay-restore":
    case "fine-decide":
    case "fine-undo":
    case "dues-set":
    case "dues-undo": return reducePay(s, a);
    case "connect-edit":
    case "connect-undo": return reduceConnect(s, a);
    case "privacy-edit":
    case "privacy-undo":
    case "dsr-decide":
    case "dsr-undo":
    case "retention-sign":
    case "retention-unsign": return reducePrivacy(s, a);
    case "prior-add":
    case "prior-check":
    case "prior-uncheck":
    case "prior-undo": return reducePrior(s, a);
    case "salary-hold":
    case "salary-release": return reduceHolds(s, a);
    case "audit-append":
    case "audit-check":
    case "audit-tamper": return reduceAudit(s, a);
    case "rule-change-step":
    case "rule-change-undo": return reduceRuleChange(s, a);
    case "esign": return reduceEsign(s, a);
    case "bonus-new":
    case "bonus-remove":
    case "bonus-send":
    case "bonus-unsend":
    case "bonus-decide":
    case "bonus-undecide": return reduceBonus(s, a);
    case "commission-prepare":
    case "commission-unprepare":
    case "commission-decide":
    case "commission-undecide": return reduceCommission(s, a);
    case "policy-ack":
    case "policy-unack": return reducePolicies(s, a);
    case "ask-new":
    case "ask-mark":
    case "ask-unmark":
    case "ask-print":
    case "signing-edit":
    case "signing-undo":
    case "template-save":
    case "template-undo": return reduceAsks(s, a);
    case "task-assign":
    case "task-unassign":
    case "task-mark-done":
    case "task-reopen":
    case "task-comment":
    case "task-uncomment":
    case "swap-ask":
    case "swap-ask-undo":
    case "swap-decide":
    case "swap-undecide": return reduceTasks(s, a);
    case "chat-start":
    case "chat-send":
    case "chat-read":
    case "chat-ack":
    case "chat-vote": return reduceMessages(s, a);
    case "doc": return reduceDocs(s, a.op);
    case "expiry-renew":
    case "expiry-unrenew":
    case "expiry-upload":
    case "expiry-unupload":
    case "gov-status":
    case "gov-assign":
    case "gov-comment":
    case "gov-uncomment":
    case "gov-reply":
    case "gov-unreply": return reduceExpiry(s, a);
    case "recon-load":
    case "recon-unload":
    case "recon-resolve":
    case "recon-unresolve":
    case "recon-match":
    case "recon-unmatch":
    case "recon-rule-add":
    case "recon-rule-remove":
    case "recon-ready":
    case "recon-unready":
    case "recon-sign":
    case "recon-unsign": return reduceRecon(s, a);
    case "it-log":
    case "it-unlog": return reduceIt(s, a);
    case "pro-share":
    case "pro-unshare":
    case "pro-seen":
    case "pro-say":
    case "pro-unsay":
    case "pro-ask":
    case "pro-unask":
    case "pro-answer":
    case "pro-unanswer":
    case "pro-quote":
    case "pro-unquote":
    case "pro-decide":
    case "pro-undecide":
    case "pro-move":
    case "pro-unmove":
    case "pro-set": return reducePro(s, a);
    case "appr-self-save":
    case "appr-self-send":
    case "appr-self-reopen":
    case "appr-mgr-save":
    case "appr-mgr-send":
    case "appr-mgr-reopen":
    case "appr-move":
    case "appr-move-undo":
    case "appr-lock":
    case "appr-unlock":
    case "appr-signoff":
    case "appr-signoff-undo":
    case "appr-ack":
    case "appr-ack-undo":
    case "appr-note":
    case "appr-note-undo":
    case "appr-remind":
    case "appr-remind-undo":
    case "appr-stage":
    case "appr-stage-undo":
    case "appr-cycle-save":
    case "appr-cycle-remove":
    case "appr-weight":
    case "appr-proposal":
    case "appr-proposal-undo":
    case "appr-auto": return reduceAppraisal(s, a);
    case "sh-do": return reduceShifts(s, a);
    case "fleet-log":
    case "fleet-unlog": return reduceFleet(s, a);
    case "rec": return reduceRec(s, a);
    case "okr-log":
    case "okr-unlog": return reduceOkr(s, a);
    case "intel": return reduceIntel(s, a);
    case "gov-log":
    case "gov-unlog": return reduceGov(s, a);
    case "ops-log":
    case "ops-unlog":
    case "ops-set": return reduceOps(s, a);
    case "ip-log":
    case "ip-unlog": return reduceIp(s, a);
    case "docread-add":
    case "docread-edit":
    case "docread-target":
    case "docread-reason":
    case "docread-prepare":
    case "docread-unprepare":
    case "docread-handover":
    case "docread-decide":
    case "docread-undecide":
    case "docread-remove": return reduceDocread(s, a);
    case "clock-consent":
    case "clock-consent-withdraw":
    case "clock-event":
    case "clock-undo":
    case "clock-pause":
    case "clock-resume":
    case "clock-online":
    case "clock-now":
    case "clock-setting":
    case "clock-photo-view": return reduceClock(s, a);
  }
}

/**
 * The demo store. `data` is the company as the state makes it (IBANs
 * entered re-run the salary file check); `source` answers "would this
 * IBAN pass?"; `state` holds every choice made; `dispatch` changes it.
 */
export interface Demo {
  source: DemoSource;
  data: DemoData;
  state: DemoState;
  dispatch(a: Action): void;
}

/** A browser that signed in before starts signed in (sign-in.ts). */
function signedInAtLoad(s: DemoState, src: DemoSource): DemoState {
  const d = src.at({});
  const who = readSignedIn(otherStaff(d), seatHolders(d));
  return who === null ? s : { ...s, role: who.role, meId: who.meId,
    seatGrants: who.grants ?? [], readOnly: who.readOnly === true,
    signedIn: true };
}

const DemoContext = createContext<Demo | null>(null);

/** Demo state lives in memory only: a reload starts the story again. */
export function DemoProvider(p: { source: DemoSource;
  children: ReactNode }) {
  const [state, rawDispatch] = useReducer(reduce, INITIAL,
    (s0) => signedInAtLoad(s0, p.source));
  const data = useMemo(() => withMe(p.source.at(state.ibans), state.meId,
    state.role === "manager"), [p.source, state.ibans, state.meId,
    state.role]);
  const latest = useRef({ state, data });
  latest.current = { state, data };
  /** Every action that matters also adds one entry to the audit trail
   * (audit-actions.ts), once it changed something. */
  const dispatch = useCallback((a: Action): void => {
    const { state: s, data: d } = latest.current;
    const next = reduce(s, a);
    rawDispatch(a);
    const entry = next === s ? null : auditFor(a, s, d);
    if (entry === null) return;
    const ap: Action = { type: "audit-append", entry };
    rawDispatch(ap);
    latest.current = { state: reduce(next, ap), data: d };
  }, []);
  const value = useMemo(() => ({ source: p.source, data, state,
    dispatch }), [p.source, data, state, dispatch]);
  return (
    <DemoContext.Provider value={value}>{p.children}</DemoContext.Provider>
  );
}

/** The store, or null outside the provider (shared templates). */
export function useOptionalDemo(): Demo | null {
  return useContext(DemoContext);
}

export function useDemo(): Demo {
  const v = useContext(DemoContext);
  if (v === null) throw new Error("useDemo outside DemoProvider");
  return v;
}
