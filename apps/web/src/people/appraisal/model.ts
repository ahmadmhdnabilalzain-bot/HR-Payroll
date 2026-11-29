import {
  apprPace,
  apprStageNow,
  apprSuggest,
  apprTemplateFor,
  APPR_BLANK_MANAGER,
  APPR_BLANK_SELF,
  APPR_TEMPLATES,
  type ApprCycleSpec,
  type ApprFinal,
  type ApprGoal,
  type ApprManagerForm,
  type ApprSelfForm,
  type ApprStageId,
  type ApprSuggestion,
  type ApprTemplate,
} from "../../demo/data/appraisal-rules";
import type { ApprReviewSeed } from "../../demo/data/appraisal-types";
import type { DemoData } from "../../demo/data/types";
import type { ApprAck, ApprMove } from "../../demo/appraisal-state";
import type { DemoState } from "../../demo/state";
import { shortDay } from "../team/common";

/**
 * Appraisals as the screens read them: the cycles as the demo has
 * changed them, and each review with its status, its suggested rating
 * and its final rating. Pure over (data, state). What a viewer may see
 * of a review is decided in access.ts, never here.
 */

export interface CycleView {
  spec: ApprCycleSpec;
  stage: ApprStageId | "draft";
  locked: boolean;
  sharedOn: string | null;
  /** The cycle's ratings are final and shared. */
  closed: boolean;
  /** A cycle made in the demo, not seeded. */
  made: boolean;
}

export type ReviewStatus = "not-started" | "self-draft" | "self-in" |
  "manager-draft" | "manager-in" | "locked" | "shared" | "acknowledged";

export interface ReviewView {
  id: string;
  cycle: CycleView;
  employeeId: string;
  name: string;
  title: string;
  departmentId: string;
  departmentText: string;
  grade: number;
  gradeCode: string;
  managerId: string | null;
  managerName: string;
  template: ApprTemplate;
  goals: ApprGoal[];
  selfSent: boolean;
  selfForm: ApprSelfForm;
  selfStarted: boolean;
  selfSentOn: string | null;
  managerSent: boolean;
  managerForm: ApprManagerForm;
  managerStarted: boolean;
  managerSentOn: string | null;
  suggestion: ApprSuggestion;
  /** What the manager rated (once sent). */
  managerRating: number | null;
  move: ApprMove | null;
  /** After calibration: the rating that stands. */
  finalRating: number | null;
  final: ApprFinal | null;
  ack: ApprAck | null;
  status: ReviewStatus;
}

export const today = (d: DemoData): string => d.people.asOf;

/** The cycles as the demo has them: seeded, made, opened, locked. */
export function cycleViews(d: DemoData, s: DemoState): CycleView[] {
  const seeded = d.appraisal.cycles();
  const ids = new Set(seeded.map((c) => c.id));
  const specs = [...seeded.map((c) => s.apprCycles[c.id] ?? c),
    ...Object.values(s.apprCycles).filter((c) => !ids.has(c.id))];
  return specs.map((spec) => {
    const stage = apprStageNow({ published: spec.published,
      stage: s.apprStage[spec.id] ?? spec.stage, dates: spec.dates },
    today(d));
    const signed = s.apprSigned[spec.id];
    return { spec, stage, locked: spec.locked ||
      s.apprLocked[spec.id] !== undefined,
    sharedOn: signed?.on ?? spec.sharedOn, closed: stage === "shared",
    made: !ids.has(spec.id) };
  });
}

export const cycleById = (d: DemoData, s: DemoState, id: string)
  : CycleView | undefined => cycleViews(d, s).find((c) => c.spec.id === id);

/** The cycle people are working in: the open annual cycle first. */
export function currentCycle(d: DemoData, s: DemoState)
  : CycleView | undefined {
  const all = cycleViews(d, s);
  return all.find((c) => c.spec.id === "cyc-2026") ??
    all.find((c) => !c.closed && c.stage !== "draft") ?? all[0];
}

/** Everyone a cycle's scope covers, as review seeds (blank forms). */
function scopeSeeds(d: DemoData, cycle: ApprCycleSpec): ApprReviewSeed[] {
  const sc = cycle.scope;
  return d.people.people().filter((p) => p.leftOn === null &&
    p.joinedOn <= cycle.joinedBy &&
    (sc.mode === "all" || (sc.mode === "departments" &&
      sc.departmentIds.includes(p.departmentId)) ||
      (sc.mode === "grades" && p.grade >= sc.gradeMin &&
        p.grade <= sc.gradeMax))).map((p) => ({
    id: `apr-${cycle.id}-${p.id}`, cycleId: cycle.id, employeeId: p.id,
    managerId: d.grades.reportsTo(p.id)?.manager?.employeeId ?? null,
    self: null, manager: null, managerDraft: null, final: null }));
}

function templateOf(s: DemoState, cycleId: string, grade: number)
  : ApprTemplate {
  const t = apprTemplateFor(grade);
  const w = s.apprWeights[cycleId]?.[t.id];
  return w === undefined ? t : { ...t, goalsWeight: w };
}

const lastMove = (s: DemoState, id: string): ApprMove | null =>
  [...s.apprMoves].reverse().find((m) => m.reviewId === id) ?? null;

function statusOf(c: CycleView, sent: boolean, started: boolean,
  mSent: boolean, mStarted: boolean, ack: ApprAck | null): ReviewStatus {
  if (c.closed) return ack === null ? "shared" : "acknowledged";
  if (c.locked) return "locked";
  if (mSent) return "manager-in";
  if (mStarted) return "manager-draft";
  if (sent) return "self-in";
  return started ? "self-draft" : "not-started";
}

function viewOf(d: DemoData, s: DemoState, c: CycleView,
  r: ApprReviewSeed): ReviewView {
  const p = d.people.person(r.employeeId);
  const g = d.grades.of(r.employeeId);
  const grade = g?.grade ?? p?.grade ?? 3;
  const template = templateOf(s, c.spec.id, grade);
  const goals = d.appraisal.goals(r.employeeId);
  const selfLive = s.apprSelf[r.id];
  const selfSent = selfLive === undefined ? r.self !== null
    : selfLive.sentOn !== null;
  const selfForm = selfLive?.form ?? r.self ?? APPR_BLANK_SELF;
  const selfStarted = selfSent || selfLive !== undefined;
  const mLive = s.apprMgr[r.id];
  const seedMgr = r.manager ?? r.managerDraft;
  const managerSent = mLive === undefined ? r.manager !== null
    : mLive.sentOn !== null;
  const managerForm = mLive?.form ?? seedMgr ?? APPR_BLANK_MANAGER;
  const managerStarted = managerSent || mLive !== undefined ||
    r.managerDraft !== null;
  const hasMgrRatings = Object.keys(managerForm.ratings).length > 0;
  const rated = hasMgrRatings ? managerForm.ratings : selfForm.ratings;
  const suggestion = apprSuggest({ goals, template,
    competencyRatings: rated, competencyBy: hasMgrRatings ? "manager"
      : Object.keys(selfForm.ratings).length > 0 ? "self" : "none",
    pace: apprPace(c.spec.periodStart, today(d)) });
  const move = lastMove(s, r.id);
  const managerRating = managerSent ? managerForm.rating : null;
  const finalRating = r.final?.rating ?? move?.to ?? managerRating;
  const ack = s.apprAcks[r.id] ?? null;
  return { id: r.id, cycle: c, employeeId: r.employeeId,
    name: p?.name.en ?? r.employeeId, title: p?.role.en ?? "",
    departmentId: p?.departmentId ?? "", departmentText:
      p?.department.en ?? "", grade, gradeCode: g?.code ?? `${grade}`,
    managerId: r.managerId, managerName: r.managerId === null
      ? "Board chair (outside the company)"
      : d.people.person(r.managerId)?.name.en ?? "", template, goals,
    selfSent, selfForm, selfStarted,
    selfSentOn: selfLive?.sentOn ?? (selfSent ? seedDay(c, r.id, 1) : null),
    managerSent, managerForm, managerStarted,
    managerSentOn: mLive?.sentOn ?? (managerSent ? seedDay(c, r.id, 2)
      : null), suggestion, managerRating, move, finalRating,
    final: r.final, ack, status: statusOf(c, selfSent, selfStarted,
      managerSent, managerStarted, ack) };
}

/** A fixed day inside the cycle for a seeded step (no clock). */
function seedDay(c: CycleView, id: string, step: number): string {
  const n = [...id].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const base = step === 1 ? c.spec.dates.opens : c.spec.dates.selfDue;
  const day = Number(base.slice(8, 10)) + 2 + (n % 6) * step;
  const m = base.slice(0, 8);
  return `${m}${String(Math.min(day, 28)).padStart(2, "0")}`;
}

/** Every review of a cycle, in the order of the roster. */
export function reviewViews(d: DemoData, s: DemoState, cycleId: string)
  : ReviewView[] {
  const c = cycleById(d, s, cycleId);
  if (c === undefined) return [];
  const seeded = d.appraisal.reviews(cycleId);
  const rows = seeded.length > 0 || !c.made ? seeded
    : scopeSeeds(d, c.spec);
  return rows.map((r) => viewOf(d, s, c, r));
}

export function reviewById(d: DemoData, s: DemoState, id: string)
  : ReviewView | undefined {
  const m = /^apr-(.+)-(emp-\d+)$/.exec(id);
  return m === null ? undefined
    : reviewViews(d, s, m[1]!).find((r) => r.id === id);
}

/** One person's review in a cycle (or the current one). */
export function reviewOf(d: DemoData, s: DemoState, employeeId: string,
  cycleId?: string): ReviewView | undefined {
  const c = cycleId ?? currentCycle(d, s)?.spec.id;
  return c === undefined ? undefined
    : reviewViews(d, s, c).find((r) => r.employeeId === employeeId);
}

export const STATUS_WORD: Record<ReviewStatus, string> = {
  "not-started": "Not started", "self-draft": "Self review in progress",
  "self-in": "Waiting for the manager",
  "manager-draft": "Manager review in progress",
  "manager-in": "With calibration", locked: "Locked for sign-off",
  shared: "Result shared", acknowledged: "Acknowledged" };

export const TEMPLATES = APPR_TEMPLATES;

/** The cycle's scope in words ("Everyone", "3 departments"). */
export function scopeText(d: DemoData, spec: ApprCycleSpec): string {
  const sc = spec.scope;
  if (sc.mode === "all") return "Everyone who joined by " +
    shortDay(spec.joinedBy);
  if (sc.mode === "grades") return `Grades ${sc.gradeMin} to ${sc.gradeMax}`;
  const names = sc.departmentIds.map((id) =>
    d.departments().find((x) => x.id === id)?.name.en ?? id);
  return names.join(", ");
}
