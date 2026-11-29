import {
  calculateGratuity,
  GRATUITY_PACKS,
  parseIsoDate,
  formatIsoDate,
  type Fils,
} from "@payroll/engine";
import { AS_OF } from "./calendar";
import { apprTemplateFor } from "./appraisal";
import {
  gradeLadder,
  levelNameOf,
  personGrade,
  roleProfile,
  SUB_GRADES,
  type SubGrade,
} from "./grades";
import type { DemoCompany, DemoEmployee } from "./types";

/**
 * Career lattice (docs/specs/2026-11-29-intel-pay.md, section 6). For a
 * person: the next two grades, the skills and competencies the roles
 * there ask for (from role profiles and the appraisal templates), and a
 * gratuity ESTIMATE from the engine only. No savings or investment
 * growth rates, no return, no financial-promotion wording (LEDGER 24l).
 * A map, not a plan: a promotion is never promised.
 */

export interface Step {
  code: string;
  grade: number;
  sub: SubGrade;
  levelName: string;
  /** A new level, or only the next step inside the same level. */
  newLevel: boolean;
}

export interface RoleAsk {
  jobKey: string;
  title: string;
  responsibilities: string[];
  kpis: string[];
}

export interface StepView {
  step: Step;
  /** Roles held at this level in the person's department. */
  roles: RoleAsk[];
  /** Responsibilities the person's own role does not already list. */
  newAsks: string[];
  /** Competencies the appraisal asks at this level that it did not. */
  newCompetencies: { title: string; asks: string }[];
  /** Lowest basic of the sub-grade: HR and the General manager only. */
  basicFloor: Fils | null;
}

export interface Projection {
  /** Years of service at the date. */
  years: number;
  date: string;
  /** The engine's amount at the current basic; null when none applies. */
  atCurrentBasic: Fils | null;
  /** HR and the General manager only: at the next step's lowest basic. */
  atNextBasic: Fils | null;
  note: string;
}

export interface Lattice {
  employeeId: string;
  current: Step;
  next: StepView[];
  projections: Projection[];
  assumptions: string[];
}

const MAX = 10;

function stepOf(grade: number, sub: SubGrade, from: Step | null): Step {
  return { code: `${grade}${sub}`, grade, sub, levelName: levelNameOf(grade),
    newLevel: from !== null && from.grade !== grade };
}

/** The step after one, or null at the top of the ladder. */
export function nextStep(s: Step): Step | null {
  const i = SUB_GRADES.indexOf(s.sub);
  if (i < SUB_GRADES.length - 1) {
    return stepOf(s.grade, SUB_GRADES[i + 1]!, s);
  }
  return s.grade >= MAX ? null : stepOf(s.grade + 1, "A", s);
}

const rolesAt = (c: DemoCompany, e: DemoEmployee, grade: number)
  : RoleAsk[] => {
  const keys = [...new Set(c.employees.filter((x) => x.grade === grade &&
    x.departmentId === e.departmentId).map((x) => x.jobKey))];
  return keys.flatMap((k) => {
    const r = roleProfile(c, k);
    return r === null ? [] : [{ jobKey: k, title: r.title,
      responsibilities: r.responsibilities, kpis: r.kpis }];
  });
};

export const LATTICE_ASSUMPTIONS: readonly string[] = [
  "An estimate from the labour-law gratuity formula, run by the engine on " +
    "the last basic salary.",
  "It assumes the person stays with the company to the date shown and " +
    "takes no unpaid leave.",
  "A promotion is not promised: the next grades are a map of what the " +
    "company's own roles ask for.",
];

const yearsFrom = (joining: string, years: number): string => {
  const j = parseIsoDate(joining);
  return formatIsoDate({ y: j.y + years, m: j.m, d: j.d });
};

function amountAt(e: DemoEmployee, date: string, basic: Fils): Fils | null {
  try {
    const g = calculateGratuity({ joiningDate: e.joiningDate,
      lastWorkingDate: date, unpaidLeaveDays: 0, lastBasicMonthly: basic,
      workerClass: e.workerClass }, GRATUITY_PACKS).value;
    return g.outcome === "paid" ? g.amount : null;
  } catch {
    return null;
  }
}

/** The lattice of one person; `withPay` is HR and the General manager. */
export function latticeOf(c: DemoCompany, employeeId: string,
  withPay: boolean, asOf: string = AS_OF): Lattice | null {
  const e = c.employees.find((x) => x.id === employeeId);
  const pg = personGrade(c, employeeId);
  if (e === undefined || pg === null) return null;
  const current = stepOf(pg.grade, pg.sub, null);
  const ladder = gradeLadder(c);
  const own = roleProfile(c, e.jobKey);
  const ownAsks = new Set(own?.responsibilities ?? []);
  const ownComp = new Set(apprTemplateFor(e.grade).competencies
    .map((k) => k.id));
  const next: StepView[] = [];
  let at: Step = current;
  for (let i = 0; i < 2; i++) {
    const n = nextStep(at);
    if (n === null) break;
    const roles = n.newLevel ? rolesAt(c, e, n.grade) : [];
    const level = ladder.find((l) => l.grade === n.grade);
    next.push({ step: n, roles,
      newAsks: [...new Set(roles.flatMap((r) => r.responsibilities)
        .filter((t) => !ownAsks.has(t)))],
      newCompetencies: n.newLevel ? apprTemplateFor(n.grade).competencies
        .filter((k) => !ownComp.has(k.id)).map((k) => ({ title: k.title,
          asks: k.asks })) : [],
      basicFloor: withPay ? level?.subGrades.find((x) => x.code === n.code)
        ?.basicMin ?? null : null });
    at = n;
  }
  const first = next[0]?.basicFloor ?? null;
  const projections = [5, 10].map((years): Projection => {
    const date = yearsFrom(e.joiningDate, years);
    const past = date <= asOf;
    const d = past ? asOf : date;
    const cur = amountAt(e, d, e.basicMonthly);
    return { years, date, atCurrentBasic: cur,
      atNextBasic: withPay && first !== null ? amountAt(e, d, first)
        : null,
      note: cur !== null ? (past ? "Already reached: the figure is for " +
        "today." : "From the engine at that date.")
        : e.workerClass === "uae-national" ? "Not applicable: a UAE " +
          "national's end of service is under the pension law."
          : "Not supported for this worker class." };
  });
  return { employeeId, current, next, projections,
    assumptions: [...LATTICE_ASSUMPTIONS] };
}

/** Words that would make an estimate read as financial promotion. */
export const FORBIDDEN_WORDS: readonly RegExp[] = [
  /\binvest/i, /\breturns?\b/i, /\binterest\b/i, /\bsavings?\b/i,
  /\bwealth\b/i, /\byield/i, /\bcompound/i, /\bgrowth rate/i,
  /\bgrow(s|ing)? (your|the) (money|pot|fund)/i, /\bprofit/i];

export const LATTICE_NO_PAY = "No pay figure is shown here: the team " +
  "lattice is for conversations about skills and roles.";
