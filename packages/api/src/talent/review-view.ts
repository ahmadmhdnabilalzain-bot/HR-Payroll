import type {
  Appraisal,
  AppraisalSummary,
  CycleStatus,
  PersonRef,
  ReviewKind,
  ReviewView,
  Role,
} from "@payroll/contract";
import { summarisePeers } from "./peer-summary";

/** One decrypted review with its author's employee id. */
export interface ReviewRecord extends ReviewView {
  authorEmployeeId: string | null;
}

/** The decrypted row set of one appraisal. */
export interface AppraisalRecord {
  id: string;
  cycleId: string;
  cycleStatus: CycleStatus;
  scaleValues: number[];
  questionIds: string[];
  employee: PersonRef;
  manager: PersonRef | null;
  reviews: ReviewRecord[];
  /** Active nominees only. */
  nominees: PersonRef[];
  peerMinCount: number;
  finalRating: number | null;
}

export interface Viewer {
  role: Role;
  employeeId: string | null;
}

type Who = "payroll" | "manager" | "subject" | "peer" | "other";

export function whoIs(v: Viewer, a: AppraisalRecord): Who {
  if (v.role === "owner" || v.role === "hr") return "payroll";
  const me = v.employeeId;
  if (me === null) return "other";
  if (me === a.employee.employeeId) return "subject";
  if (me === a.manager?.employeeId) return "manager";
  if (a.nominees.some((n) => n.employeeId === me)) return "peer";
  return "other";
}

const strip = (r: ReviewRecord): ReviewView => ({ kind: r.kind,
  author: r.author, status: r.status, answers: r.answers,
  overallRating: r.overallRating, submittedAt: r.submittedAt });

const one = (a: AppraisalRecord, k: ReviewKind) =>
  a.reviews.find((r) => r.kind === k) ?? null;

const progress = (r: ReviewRecord | null) => r === null ? "none"
  : r.status;

export function summaryOf(w: Who, a: AppraisalRecord): AppraisalSummary {
  const peers = a.reviews.filter((r) => r.kind === "peer");
  const closed = a.cycleStatus === "closed";
  return { id: a.id, cycleId: a.cycleId, employee: a.employee,
    manager: a.manager, selfStatus: progress(one(a, "self")),
    managerStatus: progress(one(a, "manager")),
    peersSubmitted: peers.filter((r) => r.status === "submitted").length,
    peersNominated: a.nominees.length,
    finalRating: w === "payroll" || (closed &&
      (w === "manager" || w === "subject")) ? a.finalRating : null };
}

function peersFor(w: Who, a: AppraisalRecord) {
  const open = a.cycleStatus === "open";
  const closed = a.cycleStatus === "closed";
  // Stricter than the plan: the manager sees the summary only once the
  // cycle has left `open`, so no reading before and after one more
  // submission can isolate a peer's answers.
  const allowed = w === "payroll" || (w === "manager" && !open) ||
    (w === "subject" && closed);
  if (!allowed) return null;
  const s = summarisePeers(a.reviews.filter((r) => r.kind === "peer")
    .map(strip), a.peerMinCount, false, a.scaleValues, a.nominees.length,
  a.questionIds);
  if (w !== "payroll") return s;
  return { ...s, reviews: a.reviews.filter((r) => r.kind === "peer")
    .map(strip) };
}

/** The only serialiser of appraisals (visibility per Task 4). */
export function appraisalViewFor(v: Viewer, a: AppraisalRecord)
  : Appraisal {
  const w = whoIs(v, a);
  const self = one(a, "self");
  const mgr = one(a, "manager");
  const closed = a.cycleStatus === "closed";
  const mine = v.employeeId === null ? null : a.reviews.find((r) =>
    r.kind === "peer" && r.authorEmployeeId === v.employeeId) ?? null;
  const seesSelf = w === "payroll" || w === "subject" ||
    (w === "manager" && self?.status === "submitted");
  const seesMgr = w === "payroll" || w === "manager" ||
    (w === "subject" && closed && mgr?.status === "submitted");
  return { ...summaryOf(w, a),
    self: seesSelf && self !== null ? strip(self) : null,
    managerReview: seesMgr && mgr !== null ? strip(mgr) : null,
    peers: peersFor(w, a),
    peerNominees: w === "payroll" || w === "manager" ? a.nominees : null,
    myPeerReview: mine === null ? null : strip(mine) };
}
