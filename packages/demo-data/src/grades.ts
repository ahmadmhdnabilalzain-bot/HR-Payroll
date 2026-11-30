import { fils, formatAed, type Fils } from "@payroll/engine";
import { plural } from "./display";
import { BASIC_STEP, GRADE_BASIC } from "./roster-data";
import type { DemoCompany, DemoEmployee } from "./types";
import { goalViews, reportingLineOf, type GoalView } from "./wp2";
import { departmentText, jobTitleText, managerIdFor } from "./wp3";
import { jobCatalogue } from "./wpd-structure";
import { kpiLibrary } from "./wpd-templates";
import { deptLabel, jobLabel, theEmployer } from "./workforce";

/**
 * The company grade ladder, FICTIONAL. Ten grades (the roster's own
 * 1 to 10, so every band, count and headline stays as it is), each cut
 * into three sub-grades A, B and C by where basic pay sits in the band:
 * a band is nine steps of AED 250 (floor plus 0 to 8), and A is steps
 * 0 to 2, B 3 to 5 and C 6 to 8. A person's grade is "5C": the number,
 * then the sub-grade. Nothing is typed per person; the step is read
 * back from the basic pay the roster drew.
 *
 * A position's starting grade is the lowest grade anyone holds the job
 * at, sub-grade A: a new payments officer starts at 3A. Role profiles
 * (purpose, what the role does, its KPIs, who it reports to) are the
 * words of this file plus the department's KPI library.
 */

export type SubGrade = "A" | "B" | "C";
export const SUB_GRADES: readonly SubGrade[] = ["A", "B", "C"];
const STEPS_PER_SUB = 3;

/** A function: some words name the client, read when shown. */
const LEVELS = (): Record<number, [string, string]> => ({
  1: ["Entry", `First roles in ${theEmployer()}: learning the work ` +
    "under close guidance."],
  2: ["Associate", "Routine work done without help, checked by a " +
    "senior colleague."],
  3: ["Officer", "A full role owned day to day, from the first contact " +
    "to the finished case."],
  4: ["Senior officer", "Experienced work: guiding newer colleagues and " +
    "handling the exceptions."],
  5: ["Specialist", "Expert work in one field: analysis, advice and " +
    "reviews that others rely on."],
  6: ["Senior specialist", `Leads a field for ${theEmployer()} and signs off ` +
    "the specialists' work."],
  7: ["Manager", "Runs a team, a branch or a client book and answers " +
    "for its results."],
  8: ["Senior manager", "Heads a department and sets how its work is " +
    "done."],
  9: ["Head of division", "Leads a business line and sits on the " +
    "management committee."],
  10: ["Executive", `Runs ${theEmployer()} day to day and reports to ` +
    "the board."],
});

export interface SubGradeView {
  code: string;
  sub: SubGrade;
  /** HR and the General manager only: the screens gate them. */
  basicMin: Fils;
  basicMax: Fils;
  display: { band: string };
}

export interface GradeLevel {
  grade: number;
  /** "G5". */
  code: string;
  levelName: string;
  summary: string;
  basicMin: Fils;
  basicMax: Fils;
  subGrades: SubGradeView[];
  headcount: number;
  /** Job titles anyone holds at this grade. */
  jobs: string[];
  /** Job titles a new joiner starts at, on this grade (sub-grade A). */
  startingFor: string[];
  display: { band: string; headcount: string; title: string };
}

export interface PersonGrade {
  employeeId: string;
  grade: number;
  sub: SubGrade;
  /** "5C". */
  code: string;
  levelName: string;
  /** "Grade 5C, Specialist". */
  text: string;
}

export interface StartingGrade {
  jobKey: string;
  title: string;
  departmentText: string;
  grade: number;
  code: string;
  levelName: string;
  /** "Starts at 3A (Officer)". */
  text: string;
}

const money = (v: bigint): Fils => fils(v);
const bandOf = (lo: bigint, hi: bigint): string =>
  `${formatAed(money(lo))} to ${formatAed(money(hi))}`;

/** Steps above the band floor (0 to 8) of a person's basic pay. */
export function stepOf(e: DemoEmployee): number {
  const floor = GRADE_BASIC[e.grade]!;
  return Number((BigInt(e.basicMonthly) - floor) / BASIC_STEP);
}

const subOf = (step: number): SubGrade =>
  SUB_GRADES[Math.min(2, Math.max(0, Math.floor(step / STEPS_PER_SUB)))]!;

export const levelNameOf = (grade: number): string =>
  LEVELS()[grade]?.[0] ?? `Grade ${grade}`;

/** One person's grade, or null for an id that is not on the roster. */
export function personGrade(c: DemoCompany, employeeId: string)
  : PersonGrade | null {
  const e = c.employees.find((x) => x.id === employeeId);
  if (e === undefined) return null;
  const sub = subOf(stepOf(e));
  const code = `${e.grade}${sub}`;
  const levelName = levelNameOf(e.grade);
  return { employeeId, grade: e.grade, sub, code, levelName,
    text: `Grade ${code}, ${levelName}` };
}

/** Every job's starting grade: its lowest held grade, sub-grade A. */
export function startingGrades(c: DemoCompany): StartingGrade[] {
  return jobCatalogue(c).map((j) => {
    const code = `${j.gradeMin}A`;
    const levelName = levelNameOf(j.gradeMin);
    return { jobKey: j.jobKey, title: j.title,
      departmentText: j.departmentText, grade: j.gradeMin, code,
      levelName, text: `Starts at ${code} (${levelName})` };
  }).sort((a, b) => a.grade - b.grade ||
    (a.title < b.title ? -1 : 1));
}

/** The ladder, lowest grade first. */
export function gradeLadder(c: DemoCompany): GradeLevel[] {
  const starts = startingGrades(c);
  return Object.keys(GRADE_BASIC).map(Number).sort((a, b) => a - b)
    .map((grade) => {
      const floor = GRADE_BASIC[grade]!;
      const top = floor + BASIC_STEP * 8n;
      const people = c.employees.filter((e) => e.grade === grade);
      const subGrades = SUB_GRADES.map((sub, i) => {
        const lo = floor + BASIC_STEP * BigInt(i * STEPS_PER_SUB);
        const hi = lo + BASIC_STEP * BigInt(STEPS_PER_SUB - 1);
        return { code: `${grade}${sub}`, sub, basicMin: money(lo),
          basicMax: money(hi), display: { band: bandOf(lo, hi) } };
      });
      const jobs = [...new Set(people.map((e) => jobTitleText(e.jobKey)))]
        .sort();
      const [levelName, summary] = LEVELS()[grade]!;
      return { grade, code: `G${grade}`, levelName, summary,
        basicMin: money(floor), basicMax: money(top), subGrades,
        headcount: people.length, jobs,
        startingFor: starts.filter((s) => s.grade === grade)
          .map((s) => s.title),
        display: { band: bandOf(floor, top),
          headcount: plural(people.length, "person", "people"),
          title: `Grade ${grade}, ${levelName}` } };
    });
}

/* ---------------------------------------------------------------- *
 * Reporting lines
 * ---------------------------------------------------------------- */

/** Dotted lines: a second person someone answers to for one part of
 * the work. FICTIONAL, by job so a rename keeps them. */
const DOTTED: readonly { job: string; to: string; for: string }[] = [
  { job: "aml-analyst", to: "credit-risk-manager",
    for: "customer risk reviews" },
  { job: "hr-officer", to: "finance-manager",
    for: "payroll costs and month-end accruals" },
  { job: "systems-engineer", to: "operations-manager",
    for: "changes to the payment systems" },
];

export interface LineManagerView {
  employeeId: string;
  name: string;
  title: string;
  grade: PersonGrade;
}

export interface ReportsTo {
  employeeId: string;
  /** null for the General manager, who reports to the board. */
  manager: LineManagerView | null;
  /** "Board chair (outside the company)" when manager is null. */
  managerText: string;
  dotted: (LineManagerView & { for: string }) | null;
  directReportIds: string[];
}

const viewOf = (c: DemoCompany, e: DemoEmployee): LineManagerView => ({
  employeeId: e.id, name: e.fullName, title: jobTitleText(e.jobKey),
  grade: personGrade(c, e.id)! });

/** Who a person reports to (the org chart's line), any dotted line,
 * and who reports to them. A leaver keeps the line they had. */
export function reportsTo(c: DemoCompany, employeeId: string)
  : ReportsTo | null {
  const es = c.employees;
  const e = es.find((x) => x.id === employeeId);
  if (e === undefined) return null;
  const line = reportingLineOf(c, employeeId)[0]?.employeeId ??
    managerIdFor(es, e);
  const boss = line === null ? undefined : es.find((x) => x.id === line);
  const d = DOTTED.find((x) => x.job === e.jobKey);
  const dot = d === undefined ? undefined
    : es.find((x) => x.jobKey === d.to && x.leavingDate === null);
  const reports = es.filter((x) => x.id !== e.id &&
    reportingLineOf(c, x.id)[0]?.employeeId === e.id).map((x) => x.id);
  return { employeeId,
    manager: boss === undefined ? null : viewOf(c, boss),
    managerText: boss === undefined ? "Board chair (outside the company)"
      : `${boss.fullName}, ${jobTitleText(boss.jobKey)}`,
    dotted: dot === undefined || d === undefined ? null
      : { ...viewOf(c, dot), for: d.for },
    directReportIds: reports };
}

/* ---------------------------------------------------------------- *
 * Role profiles: purpose, responsibilities, KPIs
 * ---------------------------------------------------------------- */

const ROLES = (): Record<string, [string, string[]]> => ({
  "general-manager": [`Runs ${theEmployer()} day to day and answers to the ` +
    "board for its results.", ["Sets the yearly plan and budget",
    "Chairs the management committee",
    "Signs off pay runs and senior hires"]],
  "executive-assistant": ["Keeps the General manager's office running " +
    "and the committee papers on time.", ["Manages the diary and " +
    "visitors", "Prepares and files committee papers",
    "Follows up actions agreed at meetings"]],
  "branch-manager": ["Runs one branch: its service, its staff and its " +
    "counters.", ["Leads the branch team and its rota",
    "Answers for service quality and complaints",
    "Checks the cash and counter controls each day"]],
  "customer-service-officer": ["Helps customers at the branch with " +
    "accounts, cards and questions.", ["Opens accounts and updates " +
    "customer details", "Solves queries the same day where possible",
    `Passes complaints to the ${jobLabel("branch-manager")
      .toLowerCase()}`]],
  teller: ["Serves customers at the counter with cash and payments.",
    ["Handles deposits, withdrawals and transfers",
      "Balances the till at the end of the day",
      "Spots and reports unusual transactions"]],
  "head-of-corporate": [`Leads ${deptLabel("corp").toLowerCase()}: the ` +
    "client book, the team and its growth.", ["Sets the corporate client plan",
    "Leads the relationship managers",
    "Takes large credit cases to the committee"]],
  "relationship-manager": ["Looks after a book of corporate clients " +
    "and grows it.", ["Holds regular client reviews",
    "Prepares credit applications with the client",
    "Brings in new corporate clients"]],
  "relationship-officer": ["Supports the relationship managers with " +
    "client files and requests.", ["Keeps client files complete",
    "Handles day-to-day client requests",
    "Prepares review packs before meetings"]],
  "operations-manager": ["Runs payments, reconciliations and the " +
    "archive for the whole bank.", ["Leads the operations team",
    "Makes sure payments leave before the cut-off",
    "Clears reconciliation breaks"]],
  "payments-officer": [`Sends ${theEmployer()}'s and its clients' payments ` +
    "correctly and on time.", ["Checks and releases payment " +
    "instructions", "Investigates rejected payments",
    "Keeps the payment log up to date"]],
  "operations-officer": ["Keeps the daily back-office work moving.",
    ["Matches entries in the reconciliations",
      "Processes account maintenance",
      "Prepares the daily operations report"]],
  "archive-clerk": [`Files and finds ${theEmployer()}'s records.`,
    ["Files signed documents the same day",
      "Answers archive requests within a day",
      "Keeps the archive register in order"]],
  "credit-risk-manager": [`Heads credit risk: how ${theEmployer()} ` +
    "judges and watches its lending.", ["Leads the credit analysts",
    "Reviews the watch list each month",
    "Reports credit risk to the committee"]],
  "credit-analyst": ["Studies credit applications and writes the " +
    "recommendation.", ["Reviews financial statements",
    "Writes credit papers within five days",
    "Monitors accounts on the watch list"]],
  "compliance-officer": [`Heads compliance: ${theEmployer()}'s rules ` +
    "on money laundering and conduct.", ["Leads the AML analysts",
    "Files regulatory returns on time",
    "Trains staff on the AML rules"]],
  "aml-analyst": ["Reviews alerts and unusual activity on accounts.",
    ["Closes AML alerts within three days",
      "Escalates suspicious cases",
      "Keeps case notes complete"]],
  "finance-manager": ["Heads finance: the books, the budget and the " +
    "month-end.", ["Closes the month within five working days",
    "Prepares the budget with each department",
    "Explains budget variances"]],
  accountant: [`Keeps the books and pays ${theEmployer()}'s suppliers.`,
    ["Posts journals and accruals",
      "Pays supplier invoices on time",
      "Prepares the month-end schedules"]],
  "hr-manager": ["Heads HR: people, pay and the policies behind them.",
    ["Signs off pay runs before the cut-off",
      "Leads hiring, joining and leaving",
      "Keeps the company guidelines current"]],
  "hr-officer": ["Runs the day-to-day HR work for every department.",
    ["Prepares the pay run inputs",
      "Completes joiner checklists within 30 days",
      "Answers staff questions on the HR help desk"]],
  "it-manager": ["Heads IT: the systems, access and security.",
    ["Keeps the core systems available",
      "Signs off access requests",
      "Makes sure security patches go on in time"]],
  "systems-engineer": [`Builds and keeps ${theEmployer()}'s systems running.`,
    ["Applies patches and upgrades",
      "Closes access requests within two days",
      "Monitors the core systems"]],
});

export interface RoleProfile {
  jobKey: string;
  title: string;
  departmentId: string;
  departmentText: string;
  purpose: string;
  responsibilities: string[];
  /** The department's KPI library entries the role is scored on. */
  kpis: string[];
  starting: StartingGrade;
  /** "Grades 7A to 7C" or "Grades 1A to 2C". */
  gradeRange: string;
  /** The job title the role reports to, or the board. */
  reportsToText: string;
  holderIds: string[];
}

/** One role's description, or null for a job no one holds. */
export function roleProfile(c: DemoCompany, jobKey: string)
  : RoleProfile | null {
  const j = jobCatalogue(c).find((x) => x.jobKey === jobKey);
  if (j === undefined) return null;
  const dept = j.departmentIds[0]!;
  const [purpose, responsibilities] = ROLES()[jobKey] ??
    [`${j.title} in ${departmentText(dept)}.`, []];
  const first = c.employees.find((e) => e.id === j.holderIds[0])!;
  const boss = managerIdFor(c.employees, first);
  const bossJob = boss === null ? null
    : c.employees.find((e) => e.id === boss)!.jobKey;
  return { jobKey, title: j.title, departmentId: dept,
    departmentText: j.departmentText, purpose,
    responsibilities: [...responsibilities],
    kpis: kpiLibrary(c).filter((k) => k.departmentId === dept)
      .map((k) => k.title),
    starting: startingGrades(c).find((s) => s.jobKey === jobKey)!,
    gradeRange: `Grades ${j.gradeMin}A to ${j.gradeMax}C`,
    reportsToText: bossJob === null ? "The board"
      : jobTitleText(bossJob), holderIds: j.holderIds };
}

/** Every role profile, in the job catalogue's order. */
export const roleProfiles = (c: DemoCompany): RoleProfile[] =>
  jobCatalogue(c).map((j) => roleProfile(c, j.jobKey)!);

/* ---------------------------------------------------------------- *
 * A person's KPI status
 * ---------------------------------------------------------------- */

export type KpiState = "on-track" | "at-risk" | "behind" | "none";
/** A single goal's state: a finished goal says "Done". */
export type GoalState = "done" | "on-track" | "at-risk" | "behind";

export interface PersonKpis {
  employeeId: string;
  state: KpiState;
  /** "On track", "At risk", "Behind" or "No KPIs set yet". */
  stateText: string;
  /** "2 KPIs: 1 on track, 1 at risk". */
  summary: string;
  goals: (GoalView & { state: GoalState; stateText: string })[];
}

/** Below this share of the target an at-risk goal is behind: about 20
 * points under the year's pace (82% of 2026 gone by 27 Oct). */
export const BEHIND_PCT = 62;
const KPI_WORDS: Record<KpiState | GoalState, string> = { done: "Done",
  "on-track": "On track", "at-risk": "At risk", behind: "Behind",
  none: "No KPIs set yet" };

/** The goal screens' own status, with "at risk" split: far under the
 * pace it reads "Behind". */
const goalState = (g: GoalView): GoalState => g.status === "done"
  ? "done" : g.status === "on-track" ? "on-track"
    : g.progressPct < BEHIND_PCT ? "behind" : "at-risk";

/** The person's own goals this year and the overall state in words:
 * the worst of them (behind, then at risk, then on track; a done goal
 * counts as on track). */
export function personKpis(c: DemoCompany, employeeId: string)
  : PersonKpis {
  const goals = goalViews(c, { employeeId }).filter((g) =>
    g.kind !== "department").map((g) => {
    const state = goalState(g);
    return { ...g, state, stateText: KPI_WORDS[state] };
  });
  const has = (s: KpiState) => goals.some((g) => g.state === s);
  const state: KpiState = goals.length === 0 ? "none" : has("behind")
    ? "behind" : has("at-risk") ? "at-risk" : "on-track";
  const parts = (["done", "on-track", "at-risk", "behind"] as const)
    .map((s) => [s, goals.filter((g) => g.state === s).length] as const)
    .filter(([, n]) => n > 0)
    .map(([s, n]) => `${n} ${KPI_WORDS[s].toLowerCase()}`);
  return { employeeId, state, stateText: KPI_WORDS[state], goals,
    summary: goals.length === 0 ? KPI_WORDS.none
      : `${plural(goals.length, "KPI", "KPIs")}: ${parts.join(", ")}` };
}
