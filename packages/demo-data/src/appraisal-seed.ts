import { AS_OF } from "./calendar";
import {
  apprTemplateFor,
  type ApprCycleSpec,
} from "./appraisal";
import {
  apprDraft,
  apprPace,
  apprPrefillSelf,
  apprSuggest,
  type ApprGoal,
  type ApprManagerForm,
  type ApprSelfForm,
} from "./appraisal-logic";
import type { DemoCompany, DemoEmployee } from "./types";
import { appraisalViews, goalViews, type AppraisalView } from "./wp2";
import { managerIdFor } from "./wp3";
import { personGrade } from "./grades";

/**
 * Appraisals, the seeded cycles. FICTIONAL, no randomness: every form
 * is worked out from the roster, the goals and the wp2 appraisals, so
 * the numbers match what Home already says ("Annual review 2026":
 * 19 of 29 self reviews in, 10 to come by 13 Nov). Closed cycles keep
 * the ratings wp2 holds; calibration never rewrites them.
 */

export const APPR_OPEN = "cyc-2026";
export const APPR_CALIBRATION = "cyc-2026-q4";
export const APPR_YEAR_START = "2026-01-01";

export interface ApprFinal {
  rating: number;
  selfRating: number | null;
  comment: string;
  sharedOn: string;
}

export interface ApprReviewSeed {
  id: string;
  cycleId: string;
  employeeId: string;
  managerId: string | null;
  /** The self review as sent; null while not sent. */
  self: ApprSelfForm | null;
  /** The manager's review as sent to calibration. */
  manager: ApprManagerForm | null;
  /** A manager review begun and not sent. */
  managerDraft: ApprManagerForm | null;
  /** A closed cycle's result. */
  final: ApprFinal | null;
}

export interface ApprSeed {
  cycles: ApprCycleSpec[];
  reviews: ApprReviewSeed[];
}

const hash = (s: string): number => [...s].reduce((a, ch) =>
  (a * 31 + ch.charCodeAt(0)) % 9973, 7);
const clamp = (n: number): number => Math.min(5, Math.max(1, n));

const CYCLES: ApprCycleSpec[] = [
  { id: "cyc-2025", name: "Annual review 2025", kind: "annual",
    periodStart: "2025-01-01", periodEnd: "2025-12-31",
    dates: { opens: "2026-01-12", selfDue: "2026-01-30",
      managerDue: "2026-02-13", calibrationDue: "2026-02-20",
      signoffDue: "2026-02-25", sharedOn: "2026-02-27" },
    scope: { mode: "all" }, joinedBy: "2025-06-30", published: true,
    stage: "shared", locked: true, sharedOn: "2026-02-27",
    fromCycleId: null },
  { id: "cyc-2026-mid", name: "Mid-year review 2026", kind: "mid-year",
    periodStart: "2026-01-01", periodEnd: "2026-06-30",
    dates: { opens: "2026-07-01", selfDue: "2026-07-17",
      managerDue: "2026-07-24", calibrationDue: "2026-07-28",
      signoffDue: "2026-07-30", sharedOn: "2026-07-31" },
    scope: { mode: "all" }, joinedBy: "2025-12-31", published: true,
    stage: "shared", locked: true, sharedOn: "2026-07-31",
    fromCycleId: "cyc-2025" },
  { id: APPR_CALIBRATION, kind: "mid-year", fromCycleId: "cyc-2026-mid",
    name: "Branches and operations review, Q4 2026",
    periodStart: "2026-01-01", periodEnd: "2026-09-30",
    dates: { opens: "2026-10-05", selfDue: "2026-10-14",
      managerDue: "2026-10-21", calibrationDue: "2026-11-04",
      signoffDue: "2026-11-10", sharedOn: "2026-11-13" },
    scope: { mode: "departments", departmentIds: ["dept-retail",
      "dept-ops", "dept-corp"] }, joinedBy: "2026-06-30",
    published: true, stage: "calibration", locked: false, sharedOn: null },
  { id: APPR_OPEN, name: "Annual review 2026", kind: "annual",
    periodStart: "2026-01-01", periodEnd: "2026-12-31",
    dates: { opens: "2026-10-01", selfDue: "2026-11-13",
      managerDue: "2026-12-04", calibrationDue: "2026-12-11",
      signoffDue: "2026-12-16", sharedOn: "2026-12-18" },
    scope: { mode: "all" }, joinedBy: "2026-06-30", published: true,
    stage: "self", locked: false, sharedOn: null,
    fromCycleId: "cyc-2026-mid" },
];

/** The goals of a person as the rating rules read them. */
export function apprGoalsOf(c: DemoCompany, employeeId: string)
  : ApprGoal[] {
  return goalViews(c, { employeeId }).filter((g) =>
    g.kind !== "department").map((g) => ({ id: g.id, title: g.title,
    unit: g.unit, progressPct: g.progressPct, weight: g.weight,
    status: g.status }));
}

const WISHES = [
  "More time on complex cases with a senior colleague.",
  "A course on writing clear reports.",
  "A short move to another team to see how the work connects.",
  "Chances to coach a new joiner.",
  "A certificate course in my field.",
];
const TRAINING = ["Excel for reporting", "Customer conversations",
  "Risk and controls refresher", "Leading a small team",
  "Presenting to managers"];
const NOTES = ["Check the workload before the new year.",
  "Raise the training request with HR.", "Talk about the next grade.",
  "Keep the same pace into Q1."];

const comp = (e: DemoEmployee, c: DemoCompany) => apprTemplateFor(
  personGrade(c, e.id)?.grade ?? e.grade);

function selfOf(c: DemoCompany, e: DemoEmployee, overall: number)
  : ApprSelfForm {
  const goals = apprGoalsOf(c, e.id);
  const ratings: Record<string, number> = {};
  const comments: Record<string, string> = {};
  for (const k of comp(e, c).competencies) {
    ratings[k.id] = clamp(overall + (hash(e.id + k.id) % 3) - 1);
  }
  const first = comp(e, c).competencies[0]!;
  comments[first.id] = "My goals are moving at the pace of the year.";
  const n = hash(e.id) % 3;
  return { ...apprPrefillSelf(goals, apprPace(APPR_YEAR_START, AS_OF)),
    ratings, comments, wishes: WISHES[hash(e.id) % WISHES.length]!,
    training: TRAINING.slice(n, n + (hash(e.id + "t") % 3)) };
}

/** A manager review sent: competencies a step off the person's own,
 * the suggested rating moved by `delta`, the drafted comment. */
function managerOf(c: DemoCompany, e: DemoEmployee, self: ApprSelfForm,
  delta: number, comment: string | null): ApprManagerForm {
  const t = comp(e, c);
  const ratings: Record<string, number> = {};
  for (const k of t.competencies) {
    ratings[k.id] = clamp((self.ratings[k.id] ?? 3) -
      (hash(k.id + e.id) % 2));
  }
  const pace = apprPace(APPR_YEAR_START, AS_OF);
  const goals = apprGoalsOf(c, e.id);
  const s = apprSuggest({ goals, template: t, competencyRatings: ratings,
    competencyBy: "manager", pace });
  const draft = apprDraft(e.fullName, goals, pace);
  return { ratings, rating: clamp((s.rating ?? 3) + delta),
    comment: comment ?? draft.text,
    notes: NOTES[hash(e.id + "n") % NOTES.length]! };
}

/** Annual 2026: who has sent what (wp2 says who sent the self review). */
const EARLY_SENT = new Set(["emp-007", "emp-008", "emp-013", "emp-012",
  "emp-006", "emp-022", "emp-023", "emp-027", "emp-031"]);
const EARLY_DRAFT = new Set(["emp-003", "emp-021"]);

function annualReview(c: DemoCompany, a: AppraisalView, e: DemoEmployee)
  : ApprReviewSeed {
  const sent = a.status !== "not-started";
  const self = sent ? selfOf(c, e, a.selfRating ?? 3) : null;
  const manager = self !== null && EARLY_SENT.has(e.id)
    ? managerOf(c, e, self, 0, null) : null;
  const managerDraft = self !== null && EARLY_DRAFT.has(e.id)
    ? { ...managerOf(c, e, self, 0, ""), rating: null,
      comment: "" } : null;
  return { id: a.id, cycleId: a.cycleId, employeeId: e.id,
    managerId: a.reviewerId, self, manager, managerDraft, final: null };
}

/** Q4: every review is in. Two managers rate away from the rest, one
 * rating has no comment, one goes against the KPIs: all on purpose, so
 * calibration has something to find. */
const Q4_DELTA: Record<string, number> = { "emp-004": -2, "emp-011": 1 };
const Q4_NO_COMMENT = new Set(["emp-019"]);
const Q4_AGAINST = new Map([["emp-020", 2]]);

function q4Review(c: DemoCompany, e: DemoEmployee): ApprReviewSeed {
  const boss = managerIdFor(c.employees, e);
  const self = selfOf(c, e, 2 + (hash(e.id) % 3));
  const delta = Q4_AGAINST.get(e.id) ?? Q4_DELTA[boss ?? ""] ?? 0;
  const manager = managerOf(c, e, self, delta,
    Q4_NO_COMMENT.has(e.id) ? "" : null);
  return { id: `apr-${APPR_CALIBRATION}-${e.id}`,
    cycleId: APPR_CALIBRATION, employeeId: e.id, managerId: boss, self,
    manager, managerDraft: null, final: null };
}

function closedReview(a: AppraisalView, sharedOn: string)
  : ApprReviewSeed {
  return { id: a.id, cycleId: a.cycleId, employeeId: a.employeeId,
    managerId: a.reviewerId, self: null, manager: null,
    managerDraft: null, final: { rating: a.rating ?? 3,
      selfRating: a.selfRating, comment: a.comment, sharedOn } };
}

/** Who a scope covers on a day (used for the seeded Q4 cycle). */
export function apprInScope(c: DemoCompany, spec: ApprCycleSpec)
  : DemoEmployee[] {
  return c.employees.filter((e) => e.joiningDate <= spec.joinedBy &&
    (e.leavingDate === null || e.leavingDate > AS_OF) &&
    (spec.scope.mode === "all" ||
      (spec.scope.mode === "departments" &&
        spec.scope.departmentIds.includes(e.departmentId)) ||
      (spec.scope.mode === "grades" && e.grade >= spec.scope.gradeMin &&
        e.grade <= spec.scope.gradeMax)));
}

export function apprSeed(c: DemoCompany): ApprSeed {
  const byId = new Map(c.employees.map((e) => [e.id, e]));
  const reviews: ApprReviewSeed[] = [];
  for (const spec of CYCLES) {
    if (spec.id === APPR_CALIBRATION) {
      reviews.push(...apprInScope(c, spec).map((e) => q4Review(c, e)));
      continue;
    }
    for (const a of appraisalViews(c, { cycleId: spec.id })) {
      const e = byId.get(a.employeeId)!;
      reviews.push(spec.id === APPR_OPEN ? annualReview(c, a, e)
        : closedReview(a, spec.sharedOn ?? spec.dates.sharedOn));
    }
  }
  return { cycles: CYCLES.map((x) => ({ ...x })), reviews };
}
