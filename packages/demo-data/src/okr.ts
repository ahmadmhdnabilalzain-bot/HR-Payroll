import { addDays, daysBetween } from "@payroll/engine";
import { AS_OF } from "./calendar";
import type { DemoCompany } from "./types";
import { goalViews } from "./wp2";
import { payrollBank, theEmployer } from "./workforce";

/**
 * Objectives and key results (OKRs), FICTIONAL and deterministic: five
 * company objectives for 2026 that a UAE bank would set (customer
 * service, Emiratisation, digital adoption, risk and control, a sound
 * and efficient bank), one department objective each (key results
 * linked to Goals and KPIs, so they update by themselves), quarterly
 * and personal objectives, a closed quarter with a saved review.
 *
 * Nothing here touches pay or the company: the module only reads goals
 * and the staff list. Maths and rules live in the web app (src/okr).
 */

export type OkrCycleKind = "quarter" | "year";
export type OkrLevel = "company" | "department" | "personal";
export type OkrUnit = "percent" | "count" | "minutes" | "money" | "score";
export type OkrConfidence = "on-track" | "watch" | "off-track";
export type OkrTheme = "service" | "emiratisation" | "digital" | "risk" |
  "efficiency" | "people";

export interface OkrCycle {
  id: string;
  label: string;
  kind: OkrCycleKind;
  start: string;
  end: string;
  state: "open" | "closed";
}

/** Where a key result's current value comes from, when not typed. */
export type OkrSource =
  | { kind: "goal"; goalId: string }
  | { kind: "staff"; metric: "emirati-share" };

export interface OkrObjective {
  id: string;
  cycleId: string;
  level: OkrLevel;
  title: string;
  why: string;
  ownerId: string;
  departmentId: string;
  parentId: string | null;
  contributors: string[];
  /** Relative weight among the objectives under the same parent. */
  weight: number;
  theme: OkrTheme;
}

export interface OkrKeyResult {
  id: string;
  objectiveId: string;
  title: string;
  unit: OkrUnit;
  direction: "up" | "down";
  start: number;
  target: number;
  current: number;
  /** Relative weight among the objective's key results. */
  weight: number;
  ownerId: string;
  source: OkrSource | null;
}

export interface OkrCheckIn {
  id: string;
  krId: string;
  on: string;
  byId: string;
  /** Null: a comment and a confidence only. */
  value: number | null;
  confidence: OkrConfidence;
  comment: string;
}

export interface OkrInitiative {
  id: string;
  krId: string;
  title: string;
  ownerId: string;
  dueDate: string;
  done: boolean;
}

export interface OkrReview {
  cycleId: string;
  summary: string;
  decisions: string[];
  byId: string;
  on: string;
}

export interface OkrSeed {
  asOf: string;
  cycles: OkrCycle[];
  objectives: OkrObjective[];
  keyResults: OkrKeyResult[];
  checkIns: OkrCheckIn[];
  initiatives: OkrInitiative[];
  reviews: OkrReview[];
}

export const OKR_SOURCE_NAME = "Goals and KPIs";
export const STAFF_SOURCE_NAME = "the staff list";

const CYCLES: OkrCycle[] = [
  { id: "fy-2026", label: "Year 2026", kind: "year", start: "2026-01-01",
    end: "2026-12-31", state: "open" },
  { id: "q3-2026", label: "Q3 2026", kind: "quarter",
    start: "2026-07-01", end: "2026-09-30", state: "closed" },
  { id: "q4-2026", label: "Q4 2026", kind: "quarter",
    start: "2026-10-01", end: "2026-12-31", state: "open" },
  { id: "q1-2027", label: "Q1 2027", kind: "quarter",
    start: "2027-01-01", end: "2027-03-31", state: "open" },
];

/** The department head who owns each department's objectives. */
export const DEPARTMENT_HEADS: Readonly<Record<string, string>> = {
  "dept-exec": "emp-001", "dept-retail": "emp-003",
  "dept-corp": "emp-011", "dept-ops": "emp-016",
  "dept-credit": "emp-021", "dept-compliance": "emp-024",
  "dept-fin": "emp-026", "dept-hr": "emp-028", "dept-it": "emp-030" };

/** The share of staff who are UAE nationals, one decimal (live). */
export function emiratiShare(c: DemoCompany): number {
  const on = c.employees.filter((e) => e.joiningDate <= AS_OF &&
    (e.leavingDate === null || e.leavingDate > AS_OF));
  const ae = on.filter((e) => e.nationality === "AE").length;
  return Math.round(ae * 1000 / on.length) / 10;
}

/** A source's value now, or null when it cannot be read. */
export function okrLive(c: DemoCompany, s: OkrSource): number | null {
  if (s.kind === "staff") return emiratiShare(c);
  return goalViews(c).find((g) => g.id === s.goalId)?.current ?? null;
}

interface Kr {
  id: string;
  title: string;
  unit?: OkrUnit;
  down?: true;
  start?: number;
  target?: number;
  current?: number;
  weight?: number;
  by?: string;
  goal?: string;
  staff?: true;
  /** Last check-in date (default a few days before today). */
  last?: string;
  /** Check-ins made, a week apart (default 4). */
  n?: number;
}

interface Ob {
  id: string;
  cycle: string;
  level: OkrLevel;
  title: string;
  why: string;
  owner: string;
  dept: string;
  parent?: string;
  with?: string[];
  weight?: number;
  theme: OkrTheme;
  krs: Kr[];
}

const FY = "fy-2026";
const Q3 = "q3-2026";
const Q4 = "q4-2026";

const COMPANY = (): Ob[] => [
  { id: "ob-co-service", cycle: FY, level: "company", owner: "emp-001",
    dept: "dept-exec", theme: "service", with: ["emp-003", "emp-004"],
    title: "Serve every customer faster and better",
    why: `Customers judge ${theEmployer()} by how quickly a question is ` +
      `answered.`,
    krs: [
      { id: "kr-co-service-1", goal: "goal-retail-1", weight: 40,
        title: "Customer queries solved the same day" },
      { id: "kr-co-service-2", title: "Net promoter score", unit: "score",
        start: 41, target: 55, current: 52, weight: 35 },
      { id: "kr-co-service-3", title: "Average wait time in branches",
        unit: "minutes", down: true, start: 12, target: 6, current: 7,
        weight: 25 },
      { id: "kr-co-service-4", title: "New customer deposits this year",
        unit: "money", start: 0, target: 250000000, current: 215000000,
        weight: 20 }] },
  { id: "ob-co-emirati", cycle: FY, level: "company", owner: "emp-001",
    dept: "dept-exec", theme: "emiratisation", with: ["emp-028"],
    title: "Build a skilled team with more Emiratis in it",
    why: "The board set its own target for Emirati colleagues and their " +
      "development.",
    krs: [
      { id: "kr-co-emirati-1", staff: true, start: 40, target: 50,
        weight: 40, title: "Emirati share of staff" , unit: "percent" },
      { id: "kr-co-emirati-2", unit: "count", start: 0, target: 8,
        current: 7, weight: 30, last: "2026-10-16",
        title: "Emirati graduates in the development programme" },
      { id: "kr-co-emirati-3", goal: "goal-exec-3", weight: 30,
        title: "Staff engagement score" }] },
  { id: "ob-co-digital", cycle: FY, level: "company", owner: "emp-001",
    dept: "dept-exec", theme: "digital", with: ["emp-030", "emp-003"],
    title: "Move more customers to digital banking",
    why: "Digital channels are faster for customers and cheaper to run.",
    krs: [
      { id: "kr-co-digital-1", unit: "percent", start: 31, target: 50,
        current: 46, weight: 35, title: "Customers active on the mobile app" },
      { id: "kr-co-digital-2", unit: "percent", start: 20, target: 40,
        current: 33, weight: 35, last: "2026-10-21",
        title: "Branch transactions moved to digital channels" },
      { id: "kr-co-digital-3", goal: "goal-retail-2", weight: 30,
        title: "New savings accounts opened" }] },
  { id: "ob-co-risk", cycle: FY, level: "company", owner: "emp-001",
    dept: "dept-exec", theme: "risk", with: ["emp-021", "emp-024"],
    title: "Keep risk and control strong",
    why: "A bank earns trust by finding problems before the regulator or " +
      "a customer does.",
    krs: [
      { id: "kr-co-risk-1", goal: "goal-compliance-1", weight: 30,
        title: "AML alerts closed within 3 days" },
      { id: "kr-co-risk-2", goal: "goal-compliance-3", weight: 25,
        title: "Regulatory returns filed on time" },
      { id: "kr-co-risk-3", goal: "goal-credit-1", weight: 25,
        title: "Credit files reviewed within 5 days" },
      { id: "kr-co-risk-4", unit: "count", down: true, start: 14,
        target: 0, current: 3, weight: 20, last: "2026-10-22",
        title: "Audit findings open for more than 90 days" }] },
  { id: "ob-co-efficient", cycle: FY, level: "company", owner: "emp-001",
    dept: "dept-exec", theme: "efficiency", with: ["emp-026", "emp-016"],
    title: "Run a sound and efficient bank",
    why: "Steady books and on-time payments keep customers and the " +
      "regulator at ease.",
    krs: [
      { id: "kr-co-efficient-1", goal: "goal-fin-1", weight: 30,
        title: "Month-end closes within 5 working days" },
      { id: "kr-co-efficient-2", goal: "goal-ops-1", weight: 30,
        title: "Payments sent before the daily cut-off" },
      { id: "kr-co-efficient-3", unit: "percent", down: true, start: 56,
        target: 50, current: 51, weight: 25, last: "2026-10-20",
        title: "Cost to income ratio" },
      { id: "kr-co-efficient-4", unit: "money", start: 0,
        target: 1200000, current: 960000, weight: 15, last: "2026-10-20",
        title: "Saved by moving manual work to the system" }] },
];

/** [short id, department, parent company objective, title, why, KPIs]. */
const DEPTS = (): [string, string, string, string, string, string[]][] =>
  [
  ["exec", "dept-exec", "risk", "Report clearly to the board and the " +
    "regulator", "Complete, on-time reports are the base of trust.",
  ["goal-exec-1", "goal-exec-2"]],
  ["retail", "dept-retail", "service", "Serve branch customers the same " +
    "day", "A same-day answer is what customers remember.",
  ["goal-retail-1", "goal-retail-3"]],
  ["corp", "dept-corp", "service", "Onboard corporate clients well and " +
    "on time", "New clients stay when the first month goes smoothly.",
  ["goal-corp-1", "goal-corp-2", "goal-corp-3"]],
  ["ops", "dept-ops", "efficient", "Pay on time and settle fast",
    `Late or wrong payments cost customers and ${theEmployer()}.`,
  ["goal-ops-1", "goal-ops-2", "goal-ops-3"]],
  ["credit", "dept-credit", "risk", "Review credit quickly and carefully",
    "Speed and care in credit decisions protect the loan book.",
  ["goal-credit-1", "goal-credit-2"]],
  ["compliance", "dept-compliance", "risk", "Stay ahead of financial " +
    "crime risk", "Alerts, training and returns are checked every month.",
  ["goal-compliance-1", "goal-compliance-2", "goal-compliance-3"]],
  ["fin", "dept-fin", "efficient", "Close the books on time",
    "Trusted numbers each month let managers decide early.",
  ["goal-fin-1", "goal-fin-2", "goal-fin-3"]],
  ["hr", "dept-hr", "emirati", "Look after and develop our people",
    "Pay, joining and appraisals done on time keep people with us.",
  ["goal-hr-1", "goal-hr-2", "goal-hr-3"]],
  ["it", "dept-it", "digital", "Keep digital channels secure and running",
    "Customers on the app need it to work, every day.",
  ["goal-it-1", "goal-it-2", "goal-it-3"]],
];

/** The yearly department objectives, key results linked to goals. */
function deptObjectives(c: DemoCompany): Ob[] {
  return DEPTS().map(([short, dept, parent, title, why, goals]) => ({
    id: `ob-dept-${short}`, cycle: FY, level: "department" as const,
    owner: DEPARTMENT_HEADS[dept]!, dept, parent: `ob-co-${parent}`,
    weight: 1, theme: "efficiency" as const, title, why,
    krs: goals.map((g, i) => ({ id: `kr-dept-${short}-${i + 1}`,
      goal: g, weight: 1,
      title: goalViews(c).find((x) => x.id === g)!.title })) }))
    .map((o) => ({ ...o, theme: themeOf(o.parent!) }));
}

const themeOf = (parent: string): OkrTheme => ({
  "ob-co-service": "service", "ob-co-emirati": "emiratisation",
  "ob-co-digital": "digital", "ob-co-risk": "risk",
  "ob-co-efficient": "efficiency" } as Record<string, OkrTheme>)[parent]
  ?? "efficiency";

const YEARLY_PERSONAL: Ob[] = [
  { id: "ob-p-017-fy", cycle: FY, level: "personal", owner: "emp-017",
    dept: "dept-ops", parent: "ob-dept-ops", theme: "efficiency",
    title: "Meet my yearly payment and reconciliation targets",
    why: "My own goals from the appraisal plan, kept up to date for me.",
    krs: [
      { id: "kr-p-017-fy-1", goal: "goal-emp-017-1", weight: 60,
        title: "Reconciliation breaks cleared in 2 days" },
      { id: "kr-p-017-fy-2", goal: "goal-emp-017-2", weight: 40,
        title: "Archive requests answered in a day" }] },
  { id: "ob-p-016-fy", cycle: FY, level: "personal", owner: "emp-016",
    dept: "dept-ops", parent: "ob-dept-ops", theme: "efficiency",
    title: "Lead operations to its yearly targets",
    why: "The operations manager's own goals for the year.",
    krs: [
      { id: "kr-p-016-fy-1", goal: "goal-emp-016-1", weight: 60,
        title: "Payments sent before the daily cut-off" },
      { id: "kr-p-016-fy-2", goal: "goal-emp-016-2", weight: 40,
        title: "Reconciliation breaks cleared in 2 days" }] },
];

const QUARTER: Ob[] = [
  { id: "ob-q4-ops", cycle: Q4, level: "department", owner: "emp-016",
    dept: "dept-ops", parent: "ob-dept-ops", theme: "efficiency",
    with: ["emp-017", "emp-018"], weight: 1,
    title: "Clear the October reconciliation breaks",
    why: "Old breaks hide real errors and slow the month-end.",
    krs: [
      { id: "kr-q4-ops-1", unit: "count", down: true, start: 14,
        target: 0, current: 9, weight: 60, last: "2026-10-23",
        title: "Open reconciliation breaks" },
      { id: "kr-q4-ops-2", unit: "count", down: true, start: 22,
        target: 0, current: 20, weight: 40, last: "2026-10-06", n: 2,
        title: "Unmatched bank lines older than 5 days" }] },
  { id: "ob-q4-retail", cycle: Q4, level: "department", owner: "emp-003",
    dept: "dept-retail", parent: "ob-dept-retail", theme: "service",
    with: ["emp-004", "emp-005"], weight: 1,
    title: "Get the branches ready for the year-end rush",
    why: "December is the busiest month at the counter.",
    krs: [
      { id: "kr-q4-retail-1", unit: "percent", start: 0, target: 100,
        current: 40, weight: 50, title: "Staff trained on the new queue app" },
      { id: "kr-q4-retail-2", unit: "count", down: true, start: 6,
        target: 0, current: 4, weight: 50, last: "2026-10-24",
        title: "Cash counting incidents in the quarter" }] },
  { id: "ob-q4-corp", cycle: Q4, level: "department", owner: "emp-011",
    dept: "dept-corp", parent: "ob-dept-corp", theme: "digital",
    with: ["emp-013"], weight: 1,
    title: "Onboard the fourth-quarter pipeline clients",
    why: "Signed clients this quarter set up next year's income.",
    krs: [
      { id: "kr-q4-corp-1", unit: "count", start: 0, target: 6,
        current: 1, weight: 60, last: "2026-10-22",
        title: "Pipeline clients fully onboarded" },
      { id: "kr-q4-corp-2", unit: "percent", start: 0, target: 100,
        current: 35, weight: 40, last: "2026-10-22",
        title: "Onboarding steps done in the digital portal" }] },
  { id: "ob-q4-017", cycle: Q4, level: "personal", owner: "emp-017",
    dept: "dept-ops", parent: "ob-q4-ops", theme: "efficiency", weight: 1,
    title: "Cut payment errors before the year end",
    why: "Fewer returned payments means less work for everyone.",
    krs: [
      { id: "kr-q4-017-1", unit: "count", down: true, start: 8, target: 0,
        current: 6, weight: 50, last: "2026-10-19", n: 3,
        title: "Payments returned because of my errors" },
      { id: "kr-q4-017-2", unit: "percent", start: 60, target: 100,
        current: 70, weight: 50, last: "2026-10-19", n: 3,
        title: "Payments checked twice before release" }] },
  { id: "ob-q4-016", cycle: Q4, level: "personal", owner: "emp-016",
    dept: "dept-ops", parent: "ob-q4-ops", theme: "efficiency", weight: 1,
    title: "Give the team one clear way to match bank lines",
    why: "One written matching rule saves each person an hour a week.",
    krs: [
      { id: "kr-q4-016-1", unit: "count", start: 0, target: 6,
        current: 2, weight: 100, last: "2026-10-23",
        title: "Matching rules written and agreed" }] },
  { id: "ob-q4-028", cycle: Q4, level: "personal", owner: "emp-028",
    dept: "dept-hr", parent: "ob-dept-hr", theme: "people", weight: 1,
    title: "Finish the year's appraisal round",
    why: "People should hear their result before the year closes.",
    krs: [
      { id: "kr-q4-028-1", unit: "percent", start: 0, target: 100,
        current: 85, weight: 100, last: "2026-10-23",
        title: "Self-assessments received" }] },
  { id: "ob-q4-030", cycle: Q4, level: "personal", owner: "emp-030",
    dept: "dept-it", parent: "ob-dept-it", theme: "digital", weight: 1,
    title: "Patch the core systems before the year-end freeze",
    why: "A frozen system cannot be patched in December.",
    krs: [
      { id: "kr-q4-030-1", unit: "percent", start: 0, target: 100,
        current: 55, weight: 100, last: "2026-10-24",
        title: "Critical patches applied" }] },
  { id: "ob-q4-031", cycle: Q4, level: "personal", owner: "emp-031",
    dept: "dept-it", parent: "ob-q4-030", theme: "digital", weight: 1,
    title: "Move the app logs to the new monitoring screen",
    why: "Faster alerts mean fewer customers notice an outage.",
    krs: [
      { id: "kr-q4-031-1", unit: "percent", start: 0, target: 100,
        current: 30, weight: 100, last: "2026-10-22",
        title: "Services sending logs to the new screen" }] },
  { id: "ob-q4-021", cycle: Q4, level: "personal", owner: "emp-021",
    dept: "dept-credit", parent: "ob-dept-credit", theme: "risk",
    weight: 1, title: "Clear the watch-list backlog",
    why: "Watch-list accounts reviewed late are the ones that surprise us.",
    krs: [
      { id: "kr-q4-021-1", unit: "count", down: true, start: 12,
        target: 0, current: 7, weight: 100, last: "2026-10-23",
        title: "Watch-list accounts waiting for review" }] },
];

const CLOSED: Ob[] = [
  { id: "ob-q3-ops", cycle: Q3, level: "department", owner: "emp-016",
    dept: "dept-ops", parent: "ob-dept-ops", theme: "efficiency",
    weight: 1, with: ["emp-017"],
    title: "Move payment checks to the new screen",
    why: "One screen replaces three spreadsheets.",
    krs: [
      { id: "kr-q3-ops-1", unit: "percent", start: 0, target: 100,
        current: 100, weight: 50, last: "2026-09-29", n: 8,
        title: "Payments checked on the new screen" },
      { id: "kr-q3-ops-2", unit: "count", start: 0, target: 12,
        current: 8, weight: 50, last: "2026-09-29", n: 8,
        title: "Manual payment checks removed" }] },
  { id: "ob-q3-retail", cycle: Q3, level: "department", owner: "emp-003",
    dept: "dept-retail", parent: "ob-dept-retail", theme: "service",
    weight: 1, title: "Open more savings accounts at the counter",
    why: "A savings account is the first step to a longer relationship.",
    krs: [
      { id: "kr-q3-retail-1", unit: "count", start: 0, target: 150,
        current: 118, weight: 100, last: "2026-09-30", n: 8,
        title: "New savings accounts opened in the quarter" }] },
  { id: "ob-q3-017", cycle: Q3, level: "personal", owner: "emp-017",
    dept: "dept-ops", parent: "ob-q3-ops", theme: "people", weight: 1,
    title: "Learn the reconciliation tool",
    why: "I should be able to do a month's reconciliation without help.",
    krs: [
      { id: "kr-q3-017-1", unit: "count", start: 0, target: 20,
        current: 20, weight: 60, last: "2026-09-28", n: 6,
        title: "Reconciliations done without help" },
      { id: "kr-q3-017-2", unit: "count", start: 0, target: 4,
        current: 3, weight: 40, last: "2026-09-28", n: 6,
        title: "Training modules finished" }] },
];

const INITIATIVES = (): [string, string, string, string, string, boolean][] =>
  [
  ["kr-q4-ops-2", `Ask ${payrollBank()} for the three oldest unmatched lines`,
    "emp-017", "2026-10-30", "", false],
  ["kr-q4-ops-2", "Agree matching rules for card settlements", "emp-018",
    "2026-11-06", "", false],
  ["kr-q4-ops-1", "Clear the September breaks first", "emp-017",
    "2026-10-20", "", true],
  ["kr-co-digital-2", "Move cheque deposits to the app", "emp-004",
    "2026-11-15", "", false],
  ["kr-co-emirati-1", "Open the next graduate cohort", "emp-028",
    "2026-11-12", "", false],
  ["kr-q4-corp-1", "Book kick-off calls with the three signed clients",
    "emp-013", "2026-10-29", "", false],
  ["kr-q4-030-1", "Patch the card switch test system", "emp-031",
    "2026-11-03", "", false],
  ["kr-q4-retail-1", "Run two queue app sessions per branch", "emp-005",
    "2026-11-10", "", false],
];

/** A comment for the nth check-in of a key result. */
const NOTES = ["Started the work.", "Steady week.", "Slower: waiting on " +
  "another team.", "Back on pace after a push.", "Good progress this " +
  "week.", "On the plan.", "Two items moved.", "Nearly there."];

const pct = (v: number, a: number, b: number): number =>
  b === a ? (v >= b ? 1 : 0) : Math.min(1, Math.max(0, (v - a) / (b - a)));

function confidenceOf(p: number, e: number): OkrConfidence {
  const gap = e - p;
  return gap <= 0.05 ? "on-track" : gap <= 0.1 ? "watch" : "off-track";
}

function checkInsOf(k: Kr, cur: number, o: Ob, cy: OkrCycle,
  start: number, target: number): OkrCheckIn[] {
  const n = k.n ?? 4;
  const last = k.last ?? addDays(AS_OF, -4);
  const span = Math.max(1, daysBetween(cy.start, cy.end));
  return Array.from({ length: n }, (_, i) => {
    const on = addDays(last, -7 * (n - 1 - i));
    const f = (i + 1) / n;
    const value = Math.round((start + (cur - start) * f) * 10) / 10;
    const e = Math.min(1, Math.max(0, daysBetween(cy.start, on) / span));
    return { id: `ci-${k.id}-${i + 1}`, krId: k.id, on, byId: k.by ??
      o.owner, value, confidence: confidenceOf(pct(value, start, target),
      e), comment: NOTES[(i + k.id.length) % NOTES.length]! };
  });
}

export function okrSeed(c: DemoCompany): OkrSeed {
  const obs = [...COMPANY(), ...deptObjectives(c), ...YEARLY_PERSONAL,
    ...QUARTER, ...CLOSED];
  const goals = goalViews(c);
  const cycleOf = (id: string): OkrCycle => CYCLES.find((x) =>
    x.id === id)!;
  const objectives: OkrObjective[] = obs.map((o) => ({ id: o.id,
    cycleId: o.cycle, level: o.level, title: o.title, why: o.why,
    ownerId: o.owner, departmentId: o.dept, parentId: o.parent ?? null,
    contributors: o.with ?? [], weight: o.weight ?? 1, theme: o.theme }));
  const keyResults: OkrKeyResult[] = [];
  const checkIns: OkrCheckIn[] = [];
  for (const o of obs) {
    for (const k of o.krs) {
      const g = k.goal === undefined ? undefined
        : goals.find((x) => x.id === k.goal);
      if (k.goal !== undefined && g === undefined) {
        throw new Error(`OKR source goal missing: ${k.goal}`);
      }
      const staff = k.staff === true;
      const start = g !== undefined ? 0 : k.start ?? 0;
      const target = g?.target ?? k.target ?? 100;
      const current = g?.current ?? (staff ? emiratiShare(c)
        : k.current ?? start);
      keyResults.push({ id: k.id, objectiveId: o.id,
        title: g?.title ?? k.title, unit: g === undefined
          ? k.unit ?? "percent" : g.unit === "%" ? "percent" : "count",
        direction: k.down === true ? "down" : "up", start, target,
        current, weight: k.weight ?? 1, ownerId: k.by ?? o.owner,
        source: g !== undefined ? { kind: "goal", goalId: g.id }
          : staff ? { kind: "staff", metric: "emirati-share" } : null });
      if (g === undefined && !staff) {
        checkIns.push(...checkInsOf(k, current, o, cycleOf(o.cycle),
          start, target));
      }
    }
  }
  const initiatives: OkrInitiative[] = INITIATIVES().map((x, i) => ({
    id: `ini-${i + 1}`, krId: x[0], title: x[1], ownerId: x[2],
    dueDate: x[3], done: x[5] }));
  return { asOf: AS_OF, cycles: CYCLES, objectives, keyResults, checkIns,
    initiatives, reviews: [{ cycleId: Q3, byId: "emp-001", on: "2026-10-05",
      summary: "Payment checks moved to the new screen on time. " +
        "Savings accounts reached 118 of 150 and manual checks 8 of 12. " +
        "Three key results carry into the fourth quarter.",
      decisions: ["Carry the unfinished payment checks into Q4.",
        "Keep the savings target for the next quarter."] }] };
}

/** The item page's responsibility row for a key result (wpf-signing). */
export const OKR_ITEM_OWNERS = [{ item: "okr-check-in",
  label: "Key result at risk or due a check-in",
  owner: "line-manager" as const, informed: ["hr" as const],
  slaDays: 7 }];
