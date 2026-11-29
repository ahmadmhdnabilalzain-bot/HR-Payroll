import { addDays, daysBetween } from "@payroll/engine";
import { theEmployer } from "./workforce";

/**
 * Appraisals: the rating scale, the templates by grade, the stages of a
 * cycle and what each stage allows. FICTIONAL and pure: no clock (the
 * caller passes the day), no randomness. The seed of the cycles is in
 * appraisal-seed.ts, the suggested rating and the calibration checks in
 * appraisal-logic.ts. Names here start with Appr so they never clash
 * with the team and growth words of wp2.
 */

export interface ApprScaleItem { rating: number; label: string;
  plain: string }

/** The one 1 to 5 scale, with a plain sentence for each step. */
export const APPR_SCALE: readonly ApprScaleItem[] = [
  { rating: 1, label: "Needs improvement", plain: "Most of the work is " +
    "below what the role needs. A plan to improve is agreed." },
  { rating: 2, label: "Partly meets expectations", plain: "Some of the " +
    "work meets the role and some does not yet." },
  { rating: 3, label: "Meets expectations", plain: "The work the role " +
    "needs is done well and on time." },
  { rating: 4, label: "Exceeds expectations", plain: "Goes beyond the " +
    "role in most areas." },
  { rating: 5, label: "Outstanding", plain: "A role model; results are " +
    "far beyond what the role needs." },
];

export const apprRatingText = (n: number): string =>
  APPR_SCALE.find((x) => x.rating === n)?.label ?? "Not rated yet";

export type ApprKind = "annual" | "mid-year" | "probation";
export const APPR_KINDS: readonly { id: ApprKind; label: string }[] = [
  { id: "annual", label: "Annual review" },
  { id: "mid-year", label: "Mid-year review" },
  { id: "probation", label: "Probation review" },
];

export type ApprStageId = "self" | "manager" | "calibration" | "signoff" |
  "shared";
export type ApprOwner = "employee" | "manager" | "hr" | "gm";

export interface ApprStageInfo { id: ApprStageId; label: string;
  owner: ApprOwner; plain: string }

export const APPR_STAGES: readonly ApprStageInfo[] = [
  { id: "self", label: "Self review", owner: "employee",
    plain: "Each person reviews their own year; goals and KPI results " +
      "are already filled in." },
  { id: "manager", label: "Manager review", owner: "manager",
    plain: "Managers rate their team, with a suggested rating and its " +
      "basis beside it." },
  { id: "calibration", label: "Calibration", owner: "hr",
    plain: "HR compares ratings across teams, checks the flagged ones " +
      "and moves a rating only with a reason." },
  { id: "signoff", label: "General manager sign-off", owner: "gm",
    plain: "The ratings are locked. The General manager signs them off." },
  { id: "shared", label: "Results shared", owner: "hr",
    plain: "People see their result and manager comments, and " +
      "acknowledge it." },
];

export const apprStageIndex = (s: ApprStageId): number =>
  APPR_STAGES.findIndex((x) => x.id === s);

/** The last day of each stage; the first stage opens on `opens`. */
export interface ApprStageDates {
  opens: string;
  selfDue: string;
  managerDue: string;
  calibrationDue: string;
  signoffDue: string;
  sharedOn: string;
}

export const APPR_DATE_KEYS = ["opens", "selfDue", "managerDue",
  "calibrationDue", "signoffDue", "sharedOn"] as const;

export type ApprScope =
  | { mode: "all" }
  | { mode: "departments"; departmentIds: string[] }
  | { mode: "grades"; gradeMin: number; gradeMax: number };

export interface ApprCycleSpec {
  id: string;
  name: string;
  kind: ApprKind;
  periodStart: string;
  periodEnd: string;
  dates: ApprStageDates;
  scope: ApprScope;
  /** Everyone who joined on or before this day is included. */
  joinedBy: string;
  published: boolean;
  /** The stage the cycle is in when the demo opens. */
  stage: ApprStageId;
  locked: boolean;
  sharedOn: string | null;
  /** The cycle it was made from, if any. */
  fromCycleId: string | null;
}

/** Add whole days to every date of a cycle (a copy for next year). */
export function apprShiftDates(d: ApprStageDates, days: number)
  : ApprStageDates {
  return { opens: addDays(d.opens, days),
    selfDue: addDays(d.selfDue, days),
    managerDue: addDays(d.managerDue, days),
    calibrationDue: addDays(d.calibrationDue, days),
    signoffDue: addDays(d.signoffDue, days),
    sharedOn: addDays(d.sharedOn, days) };
}

/** True when the dates are in order, each stage after the last. */
export function apprDatesInOrder(d: ApprStageDates): boolean {
  return APPR_DATE_KEYS.every((k, i) => i === 0 ||
    d[k] >= d[APPR_DATE_KEYS[i - 1]!]);
}

/**
 * The stage the calendar puts a cycle in. The calendar alone never
 * locks ratings or shares results: sign-off and sharing are people's
 * steps, so the calendar stops at calibration.
 */
export function apprStageByDay(d: ApprStageDates, day: string)
  : ApprStageId {
  if (day <= d.selfDue) return "self";
  if (day <= d.managerDue) return "manager";
  return "calibration";
}

/**
 * The stage in force: the furthest of the stage a person opened and
 * the stage the calendar gives; a draft cycle is in none.
 */
export function apprStageNow(c: { published: boolean; stage: ApprStageId;
  dates: ApprStageDates }, day: string): ApprStageId | "draft" {
  if (!c.published) return "draft";
  const byDay = apprStageByDay(c.dates, day);
  return apprStageIndex(byDay) > apprStageIndex(c.stage) ? byDay : c.stage;
}

export const apprNextStage = (s: ApprStageId): ApprStageId | null =>
  APPR_STAGES[apprStageIndex(s) + 1]?.id ?? null;

export type ApprAct = "self-edit" | "manager-edit" | "calibrate" | "lock" |
  "sign-off" | "share" | "acknowledge" | "see-result";

export interface ApprActCtx {
  stage: ApprStageId | "draft";
  locked: boolean;
  selfSubmitted: boolean;
  managerSubmitted: boolean;
}

/** What each stage allows, with the reason when it does not. */
export function apprMay(act: ApprAct, c: ApprActCtx)
  : { ok: boolean; why: string } {
  const no = (why: string) => ({ ok: false, why });
  const yes = { ok: true, why: "" };
  if (c.stage === "draft") return no("The cycle is not published yet.");
  const i = apprStageIndex(c.stage);
  const early = i <= apprStageIndex("manager");
  switch (act) {
    case "self-edit":
      if (!early) return no("The self review is closed.");
      return c.managerSubmitted
        ? no("Your manager has already sent a review.") : yes;
    case "manager-edit":
      if (!early) return no("Manager reviews are closed.");
      return c.selfSubmitted || c.stage === "manager" ? yes
        : no("Waiting for the self review.");
    case "calibrate":
      return c.stage === "calibration" && !c.locked ? yes
        : no(c.locked ? "Ratings are locked." : "Calibration is not open.");
    case "lock":
      return c.stage === "calibration" && !c.locked ? yes
        : no("Only an open calibration can be locked.");
    case "sign-off":
      return c.stage === "signoff" && c.locked ? yes
        : no("Ratings must be locked first.");
    case "share":
      return c.stage === "signoff" && c.locked ? yes
        : no("Results are shared after the sign-off.");
    case "acknowledge":
    case "see-result":
      return c.stage === "shared" ? yes
        : no("Results are not shared yet.");
  }
}

/* ---------------------------------------------------------------- *
 * Templates
 * ---------------------------------------------------------------- */

export interface ApprCompetency { id: string; title: string;
  asks: string; weight: number }

export interface ApprTemplate {
  id: string;
  name: string;
  gradeMin: number;
  gradeMax: number;
  /** Share of the rating that comes from goals and KPIs, in percent. */
  goalsWeight: number;
  competencies: ApprCompetency[];
}

const C = (id: string, title: string, asks: string, weight: number):
  ApprCompetency => ({ id, title, asks, weight });

const RESULTS = (w: number) => C("results", "Delivers results",
  "Does the work get done, on time, to the standard the role needs?", w);
const QUALITY = (w: number) => C("quality", "Quality and accuracy",
  "Is the work right the first time, with few corrections?", w);
const TEAM = (w: number) => C("team", "Teamwork",
  "Do colleagues find it easy to work with this person?", w);
const CUSTOMER = (w: number) => C("customer", "Customer focus",
  "Are customers and internal clients served well and kindly?", w);
const LEARN = (w: number) => C("learning", "Learning and growth",
  "Is this person building skills the role will need next?", w);
const OWN = (w: number) => C("ownership", "Owns the work",
  "Does this person see a task through without being chased?", w);
const RISK = (w: number) => C("risk", "Manages risk and controls",
  "Are the checks and controls of the role kept, every time?", w);
const PEOPLE = (w: number) => C("people", "Leads and develops people",
  "Does the team grow, and is it clear what each person must do?", w);

export const APPR_TEMPLATES: readonly ApprTemplate[] = [
  { id: "tpl-g1-2", name: "Entry and associate (grades 1 to 2)",
    gradeMin: 1, gradeMax: 2, goalsWeight: 60,
    competencies: [RESULTS(30), QUALITY(25), TEAM(20), CUSTOMER(15),
      LEARN(10)] },
  { id: "tpl-g3-4", name: "Officer and senior officer (grades 3 to 4)",
    gradeMin: 3, gradeMax: 4, goalsWeight: 60,
    competencies: [RESULTS(25), QUALITY(20), TEAM(15), CUSTOMER(15),
      OWN(15), LEARN(10)] },
  { id: "tpl-g5-6", name: "Specialist (grades 5 to 6)",
    gradeMin: 5, gradeMax: 6, goalsWeight: 60,
    competencies: [RESULTS(25), QUALITY(15),
      C("expertise", "Expertise and judgement", "Do others rely on " +
        "this person's advice and reviews?", 20), CUSTOMER(10), TEAM(10),
      C("coaching", "Coaching others", "Does this person help newer " +
        "colleagues get better?", 10), OWN(10)] },
  { id: "tpl-g7-8", name: "Manager (grades 7 to 8)",
    gradeMin: 7, gradeMax: 8, goalsWeight: 50,
    competencies: [RESULTS(25), PEOPLE(20),
      C("planning", "Plans and decides", "Are plans clear and decisions " +
        "made in time?", 15), RISK(15), CUSTOMER(10), TEAM(15)] },
  { id: "tpl-g9-10", name: "Head and executive (grades 9 to 10)",
    gradeMin: 9, gradeMax: 10, goalsWeight: 50,
    competencies: [RESULTS(30),
      C("direction", "Sets direction", "Does the department know where " +
        "it is going and why?", 20), PEOPLE(20), RISK(15),
      { id: "represents", weight: 15,
        get title() { return `Represents ${theEmployer()}`; },
        get asks() {
          return `Is ${theEmployer()} well served in meetings with ` +
            "clients and partners?";
        } }] },
];

/** The template for a grade (1 to 10). */
export function apprTemplateFor(grade: number): ApprTemplate {
  return APPR_TEMPLATES.find((t) => grade >= t.gradeMin &&
    grade <= t.gradeMax) ?? APPR_TEMPLATES[0]!;
}

/** Whole days between two days, never negative. */
export const apprDaysLate = (due: string, day: string): number =>
  Math.max(0, daysBetween(due, day));
