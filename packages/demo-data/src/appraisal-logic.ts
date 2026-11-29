import { daysBetween, type Fils } from "@payroll/engine";
import {
  apprDaysLate,
  apprRatingText,
  type ApprStageDates,
  type ApprStageId,
  type ApprTemplate,
} from "./appraisal";
import { MERIT_GUIDELINE, PLAN_STEP, stepsToFils } from "./wpe-planning";

/**
 * Appraisals, the rules that work things out: the suggested rating and
 * its basis, comment prompts drafted from the data, the checks that
 * flag a rating in calibration, the spread of ratings against the
 * target curve, the proposals a rating leads to and who is late.
 * Pure: the caller passes every figure and the day.
 */

/** The goal facts a rating is judged on. */
export interface ApprGoal {
  id: string;
  title: string;
  unit: string;
  /** Percent of the target reached so far. */
  progressPct: number;
  weight: number;
  status: "done" | "on-track" | "at-risk";
}

/** What is typed into a self review. */
export interface ApprSelfForm {
  ratings: Record<string, number>;
  comments: Record<string, string>;
  achievements: string;
  wishes: string;
  training: string[];
}

/** What a manager enters; notes are the manager's own until shared. */
export interface ApprManagerForm {
  ratings: Record<string, number>;
  rating: number | null;
  comment: string;
  notes: string;
}

export const APPR_BLANK_SELF: ApprSelfForm = { ratings: {}, comments: {},
  achievements: "", wishes: "", training: [] };
export const APPR_BLANK_MANAGER: ApprManagerForm = { ratings: {},
  rating: null, comment: "", notes: "" };

/** Whole days of the year gone, as a share of 364 (as the goals do). */
export const apprPace = (yearStart: string, day: string): number =>
  Math.max(1, Math.floor(daysBetween(yearStart, day) * 100 / 364));

/** Progress against the year's pace, capped at 120 percent. */
export const apprAttainment = (progressPct: number, pace: number)
  : number => Math.min(120, Math.floor(progressPct * 100 / pace));

/** 50 percent of pace or less is 1; 110 percent or more is 5. */
export const apprScoreOfAttainment = (a: number): number =>
  Math.min(5, Math.max(1, 1 + (a - 50) * 4 / 60));

const round1 = (n: number): number => Math.round(n * 10) / 10;
const halfUp = (n: number): number => Math.min(5, Math.max(1,
  Math.floor(n + 0.5)));

export interface ApprSuggestion {
  /** 1 to 5, or null when there is nothing to judge yet. */
  rating: number | null;
  score: number | null;
  goalsScore: number | null;
  competencyScore: number | null;
  /** Weighted attainment of the goals against the year's pace. */
  attainmentPct: number | null;
  /** Plain sentences: where the rating comes from. */
  basis: string[];
}

export interface ApprSuggestInput {
  goals: readonly ApprGoal[];
  template: ApprTemplate;
  /** Ratings by competency id: the manager's, else the person's own. */
  competencyRatings: Readonly<Record<string, number>>;
  /** Whose competency ratings these are, for the sentence. */
  competencyBy: "manager" | "self" | "none";
  pace: number;
  /** Overrides the template's share for goals (percent). */
  goalsWeight?: number;
}

/**
 * The suggested rating: goals against the year's pace, blended with the
 * competency ratings by the template's weights. It never decides: the
 * manager sees the basis and may set any rating.
 */
export function apprSuggest(i: ApprSuggestInput): ApprSuggestion {
  const basis: string[] = [];
  const gw = i.goalsWeight ?? i.template.goalsWeight;
  let goalsScore: number | null = null;
  let attain: number | null = null;
  if (i.goals.length > 0) {
    const w = i.goals.map((g) => g.weight > 0 ? g.weight : 1);
    const tot = w.reduce((a, b) => a + b, 0);
    attain = Math.round(i.goals.reduce((a, g, k) =>
      a + apprAttainment(g.progressPct, i.pace) * w[k]!, 0) / tot);
    goalsScore = round1(apprScoreOfAttainment(attain));
    const prog = Math.round(i.goals.reduce((a, g, k) =>
      a + g.progressPct * w[k]!, 0) / tot);
    basis.push(`Goals and KPIs: ${i.goals.length} measured, ${prog}% of ` +
      `target reached with ${i.pace}% of the year gone, so ${attain}% ` +
      `of pace. That is ${goalsScore} of 5.`);
  } else {
    basis.push("Goals and KPIs: none are set for this person yet.");
  }
  const rated = i.template.competencies.filter((c) =>
    i.competencyRatings[c.id] !== undefined);
  let compScore: number | null = null;
  if (rated.length > 0) {
    const tot = rated.reduce((a, c) => a + c.weight, 0);
    compScore = round1(rated.reduce((a, c) =>
      a + i.competencyRatings[c.id]! * c.weight, 0) / tot);
    basis.push(`Competencies: ${rated.length} of ` +
      `${i.template.competencies.length} rated by the ` +
      `${i.competencyBy === "manager" ? "manager" : "person"}, averaging ` +
      `${compScore} of 5 by the template's weights.`);
  } else {
    basis.push("Competencies: not rated yet.");
  }
  if (goalsScore === null && compScore === null) {
    return { rating: null, score: null, goalsScore, competencyScore:
      compScore, attainmentPct: attain, basis };
  }
  const score = goalsScore === null ? compScore! : compScore === null
    ? goalsScore : round1((goalsScore * gw + compScore * (100 - gw)) / 100);
  const used = goalsScore !== null && compScore !== null
    ? `${gw}% goals and ${100 - gw}% competencies` : goalsScore === null
      ? "competencies alone" : "goals alone";
  const rating = halfUp(score);
  basis.push(`Blend: ${used} gives ${score}, rounded to ${rating} ` +
    `(${apprRatingText(rating)}).`);
  return { rating, score, goalsScore, competencyScore: compScore,
    attainmentPct: attain, basis };
}

/* ---------------------------------------------------------------- *
 * Comment prompts and the prefilled self review
 * ---------------------------------------------------------------- */

export interface ApprDraft {
  wins: string[];
  atRisk: string[];
  text: string;
}

const goalLine = (g: ApprGoal): string => g.unit === "%"
  ? `${g.title}: ${g.progressPct}% of the target` : `${g.title}: ` +
    `${g.progressPct}% of the target (${g.unit})`;

/** What went well and what is at risk, from the goals only. */
export function apprDraft(name: string, goals: readonly ApprGoal[],
  pace: number): ApprDraft {
  const wins = goals.filter((g) => g.status === "done" ||
    apprAttainment(g.progressPct, pace) >= 100).map(goalLine);
  const atRisk = goals.filter((g) => g.status === "at-risk" &&
    apprAttainment(g.progressPct, pace) < 80).map(goalLine);
  const first = name.split(" ")[0] ?? name;
  const parts = [
    wins.length > 0 ? `${first} did well on: ${wins.join("; ")}.`
      : `${first} has no goal ahead of the year's pace yet.`,
    atRisk.length > 0 ? `Needs attention: ${atRisk.join("; ")}.`
      : "No goal is at risk.",
  ];
  return { wins, atRisk, text: parts.join(" ") };
}

/** The person's achievements, drafted from their goals (they edit it). */
export function apprPrefillSelf(goals: readonly ApprGoal[],
  pace: number): ApprSelfForm {
  const lines = goals.map((g) => `${goalLine(g)}` +
    `${apprAttainment(g.progressPct, pace) >= 100 ? ", ahead of pace"
      : ""}.`);
  return { ...APPR_BLANK_SELF, achievements: lines.join("\n") };
}

/* ---------------------------------------------------------------- *
 * Calibration: the spread and the flags
 * ---------------------------------------------------------------- */

/** The share of people expected at each rating (percent). */
export const APPR_TARGET: readonly { rating: number; pct: number }[] = [
  { rating: 1, pct: 5 }, { rating: 2, pct: 15 }, { rating: 3, pct: 50 },
  { rating: 4, pct: 25 }, { rating: 5, pct: 5 },
];

export interface ApprSpreadRow { rating: number; count: number;
  pct: number; targetPct: number }

export function apprSpread(ratings: readonly number[]): ApprSpreadRow[] {
  return APPR_TARGET.map((t) => {
    const count = ratings.filter((r) => r === t.rating).length;
    return { rating: t.rating, count, targetPct: t.pct,
      pct: ratings.length === 0 ? 0
        : Math.round(count * 100 / ratings.length) };
  });
}

export type ApprFlagKind = "manager-harsh" | "manager-soft" | "no-comment" |
  "against-kpi";

export interface ApprFlag { reviewId: string; kind: ApprFlagKind;
  text: string }

export interface ApprFlagRow {
  reviewId: string;
  managerId: string | null;
  rating: number;
  suggested: number | null;
  comment: string;
}

/** A manager is flagged when their average is this far from the rest. */
export const APPR_MANAGER_GAP = 0.75;
/** ... and they rated at least this many people. */
export const APPR_MIN_TEAM = 2;
/** A rating this far from the suggested one contradicts the KPIs. */
export const APPR_KPI_GAP = 2;

const mean = (n: readonly number[]): number =>
  n.reduce((a, b) => a + b, 0) / n.length;

/**
 * The checks calibration runs by itself. A manager's average is held
 * against everyone else's ratings (so one team does not move its own
 * yardstick); a rating with no comment, or two or more steps from what
 * the goals and competencies suggest, is flagged on its own.
 */
export function apprFlags(rows: readonly ApprFlagRow[]): ApprFlag[] {
  const out: ApprFlag[] = [];
  const managers = [...new Set(rows.flatMap((r) => r.managerId === null
    ? [] : [r.managerId]))];
  for (const m of managers) {
    const mine = rows.filter((r) => r.managerId === m);
    const rest = rows.filter((r) => r.managerId !== m);
    if (mine.length < APPR_MIN_TEAM || rest.length === 0) continue;
    const gap = mean(mine.map((r) => r.rating)) -
      mean(rest.map((r) => r.rating));
    if (Math.abs(gap) < APPR_MANAGER_GAP) continue;
    const kind: ApprFlagKind = gap < 0 ? "manager-harsh" : "manager-soft";
    const word = gap < 0 ? "lower" : "higher";
    for (const r of mine) {
      out.push({ reviewId: r.reviewId, kind, text: `This manager's ` +
        `ratings average ${round1(Math.abs(gap))} ${word} than everyone ` +
        `else's (${mine.length} people rated).` });
    }
  }
  for (const r of rows) {
    if (r.comment.trim() === "") {
      out.push({ reviewId: r.reviewId, kind: "no-comment",
        text: "A rating with no comment: say why." });
    }
    if (r.suggested !== null &&
      Math.abs(r.rating - r.suggested) >= APPR_KPI_GAP) {
      out.push({ reviewId: r.reviewId, kind: "against-kpi",
        text: `Rated ${r.rating}, but the goals and competencies ` +
          `suggest ${r.suggested}.` });
    }
  }
  return out;
}

/* ---------------------------------------------------------------- *
 * Outcomes: proposals only
 * ---------------------------------------------------------------- */

export type ApprProposalKind = "grade" | "pay" | "development" |
  "probation";

export interface ApprProposal {
  kind: ApprProposalKind;
  title: string;
  basis: string;
  /** Pay review only: the guideline's steps and monthly amount. */
  steps: number | null;
  indicative: Fils | null;
}

export interface ApprProposalInput {
  rating: number;
  /** Ratings of earlier cycles, newest first. */
  history: readonly number[];
  grade: number;
  joinedOn: string;
  onProbation: boolean;
  day: string;
}

/** Months of service before a grade progression is considered. */
export const APPR_TENURE_DAYS = 365;

/**
 * What a rating suggests HR looks at. Nothing here changes pay or grade:
 * each is a proposal that needs HR's sign-off and then the General
 * manager's, as a task, before anyone's record moves.
 */
export function apprProposals(i: ApprProposalInput): ApprProposal[] {
  const out: ApprProposal[] = [];
  const kept = daysBetween(i.joinedOn, i.day);
  if (i.onProbation) {
    out.push(i.rating >= 3 ? { kind: "probation", steps: null,
      indicative: null, title: "Confirm employment after probation",
      basis: `Rated ${i.rating}, ${apprRatingText(i.rating)}.` }
      : { kind: "probation", steps: null, indicative: null,
        title: "Extend probation", basis: `Rated ${i.rating}, below ` +
          "what the role needs yet." });
    return out;
  }
  const twice = i.rating >= 4 && (i.history[0] ?? 0) >= 4;
  if ((i.rating === 5 || twice) && i.grade < 10 && kept >= APPR_TENURE_DAYS) {
    out.push({ kind: "grade", steps: null, indicative: null,
      title: "Grade progression candidate",
      basis: i.rating === 5 ? "Rated 5, Outstanding." : "Rated 4 or " +
        "higher two cycles in a row." });
  }
  const steps = MERIT_GUIDELINE.find((g) => g.rating === i.rating)
    ?.steps ?? 0;
  if (i.rating >= 3 && steps > 0) {
    out.push({ kind: "pay", steps, indicative: stepsToFils(steps),
      title: "Pay review candidate", basis: `The guideline gives ${steps} ` +
        `${steps === 1 ? "step" : "steps"} at ${i.rating}, up to the ` +
        "top of the grade's band." });
  }
  if (i.rating <= 2) {
    out.push({ kind: "development", steps: null, indicative: null,
      title: "Development plan",
      basis: `Rated ${i.rating}, ${apprRatingText(i.rating)}.` });
  }
  return out;
}

/** One pay-scale step, for the screens that explain the indicative sum. */
export const APPR_STEP: Fils = PLAN_STEP;

/* ---------------------------------------------------------------- *
 * Who is late
 * ---------------------------------------------------------------- */

export type ApprLateKind = "self" | "manager" | "calibration" | "signoff";

export interface ApprLate {
  reviewId: string | null;
  kind: ApprLateKind;
  /** The person who owes the step. */
  ownerId: string;
  /** The person told when the owner stays late. */
  escalateTo: string;
  daysLate: number;
  dueOn: string;
}

export interface ApprLateRow {
  reviewId: string;
  employeeId: string;
  managerId: string | null;
  selfSubmitted: boolean;
  managerSubmitted: boolean;
}

/**
 * Overdue steps on a day. A self review is owed by the person (their
 * manager is told); a manager review by the manager (HR is told);
 * calibration is HR's and sign-off the General manager's. A step is
 * late only once its stage has opened and its last day has gone.
 */
export function apprLate(dates: ApprStageDates, stage: ApprStageId,
  rows: readonly ApprLateRow[], day: string, hrId: string, gmId: string)
  : ApprLate[] {
  const out: ApprLate[] = [];
  const past = (due: string): boolean => day > due;
  for (const r of rows) {
    if (past(dates.selfDue) && !r.selfSubmitted) {
      out.push({ reviewId: r.reviewId, kind: "self",
        ownerId: r.employeeId, escalateTo: r.managerId ?? hrId,
        daysLate: apprDaysLate(dates.selfDue, day), dueOn: dates.selfDue });
    }
    if (r.managerId !== null && past(dates.managerDue) &&
      !r.managerSubmitted) {
      out.push({ reviewId: r.reviewId, kind: "manager",
        ownerId: r.managerId, escalateTo: hrId,
        daysLate: apprDaysLate(dates.managerDue, day),
        dueOn: dates.managerDue });
    }
  }
  if (stage === "calibration" && past(dates.calibrationDue)) {
    out.push({ reviewId: null, kind: "calibration", ownerId: hrId,
      escalateTo: gmId, daysLate: apprDaysLate(dates.calibrationDue, day),
      dueOn: dates.calibrationDue });
  }
  if (stage === "signoff" && past(dates.signoffDue)) {
    out.push({ reviewId: null, kind: "signoff", ownerId: gmId,
      escalateTo: hrId, daysLate: apprDaysLate(dates.signoffDue, day),
      dueOn: dates.signoffDue });
  }
  return out;
}
