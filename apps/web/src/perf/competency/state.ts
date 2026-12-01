import { adaptGrades } from "../../demo/data/grades";
import type { Role } from "../../demo/state";
import { tenantCompany } from "../../tenant/company";
import { type Pair } from "../switches/words";
import { SEED_COMPETENCIES } from "./seed";

/**
 * The competency framework: competencies with four levels, the expected
 * level per grade band and job family, and the self and manager
 * assessments of each person. One slice. HR and the General manager
 * write the framework; a person records their own self assessment and a
 * manager records the assessments of their direct reports. The reducer
 * refuses everything else, so no screen is needed to keep a seat out.
 */
export type Level = 1 | 2 | 3 | 4;
export const LEVELS: readonly Level[] = [1, 2, 3, 4];

export interface CompetencyLevel { level: Level; label: Pair;
  behaviours: Pair[] }

export interface ExpectedRule { gradeFrom: number; gradeTo: number;
  level: Level;
  /** null means every job family. */
  familyId: string | null }

export interface Competency { id: string; name: Pair; description: Pair;
  levels: CompetencyLevel[]; expected: ExpectedRule[] }

export interface Assessment { id: number; employeeId: string;
  competencyId: string; kind: "self" | "manager"; level: Level; by: string;
  /** ISO date: the demo's today. */
  on: string }

export interface CompetencySlice {
  perfCompetencies: Competency[];
  perfAssessments: Assessment[];
  nextCompetency: number;
  nextAssessment: number;
}

/** A competency to save: a new one has `id: null`. */
export type CompetencyInput = Omit<Competency, "id"> & { id: string | null };

export type CompetencyAction =
  | { type: "comp-save"; competency: CompetencyInput; by: string;
    role: Role; at: string }
  | { type: "comp-remove"; id: string; by: string; role: Role; at: string }
  | { type: "comp-assess"; employeeId: string; competencyId: string;
    kind: "self" | "manager"; level: Level; by: string; role: Role;
    at: string };

export const COMPETENCY_INITIAL: CompetencySlice = {
  perfCompetencies: SEED_COMPETENCIES.map((c) => ({ ...c })),
  perfAssessments: [], nextCompetency: 5, nextAssessment: 1,
};

const viewOf = new WeakMap<object, ReturnType<typeof adaptGrades>>();

/** The direct reports of a manager, read from the company the screens
 * use (the same grades view, one per company). Never from an action: an
 * action names who it is about, the company says who reports to whom. */
function directReportsOf(by: string): readonly string[] {
  const c = tenantCompany();
  let v = viewOf.get(c);
  if (v === undefined) {
    v = adaptGrades(c);
    viewOf.set(c, v);
  }
  return v.reportsTo(by)?.directReportIds ?? [];
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const filled = (p: Pair): boolean => p.en.trim() !== "" &&
  p.ar.trim() !== "";

/** Why a competency cannot be saved, or null. */
export function saveProblem(c: CompetencyInput): string | null {
  if (!filled(c.name) || !filled(c.description)) return "fields";
  if (c.id !== null && !/^[a-z0-9-]+$/.test(c.id)) return "fields";
  if (c.levels.length !== 4) return "fields";
  for (const [i, l] of c.levels.entries()) {
    if (l.level !== i + 1 || !filled(l.label)) return "fields";
    if (l.behaviours.length < 1 || l.behaviours.length > 5) return "fields";
    if (l.behaviours.some((b) => !filled(b))) return "fields";
  }
  for (const r of c.expected) {
    if (!Number.isInteger(r.gradeFrom) || !Number.isInteger(r.gradeTo) ||
      r.gradeFrom < 1 || r.gradeTo < r.gradeFrom) return "rule";
    if (!LEVELS.includes(r.level)) return "rule";
  }
  return null;
}

/** Why an action is refused, or null. Pure: the same state and action
 * give the same answer, and the reducer and the screens both ask it. */
export function refusal(s: CompetencySlice, a: CompetencyAction): string |
  null {
  if (a.type === "comp-save") {
    if (a.role !== "hr" && a.role !== "gm") return "who";
    if (a.competency.id !== null && !s.perfCompetencies.some((c) =>
      c.id === a.competency.id)) return "competency";
    return saveProblem(a.competency);
  }
  if (a.type === "comp-remove") {
    if (a.role !== "hr" && a.role !== "gm") return "who";
    if (!s.perfCompetencies.some((c) => c.id === a.id)) return "competency";
    return s.perfAssessments.some((x) => x.competencyId === a.id)
      ? "used" : null;
  }
  if (!s.perfCompetencies.some((c) => c.id === a.competencyId)) {
    return "competency";
  }
  if (!LEVELS.includes(a.level)) return "level";
  if (!DATE.test(a.at)) return "date";
  if (a.kind === "self") {
    return a.by === a.employeeId && (a.role === "employee" ||
      a.role === "manager") ? null : "self";
  }
  if (a.role !== "manager" || a.by === a.employeeId) return "who";
  return directReportsOf(a.by).includes(a.employeeId) ? null : "reports";
}

export function reduceCompetency<S extends CompetencySlice>(s: S,
  a: CompetencyAction): S {
  if (refusal(s, a) !== null) return s;
  if (a.type === "comp-save") {
    const c = a.competency;
    const known = c.id;
    if (known !== null) {
      const perfCompetencies = s.perfCompetencies.map((x) =>
        x.id === known ? { ...c, id: known } : x);
      return { ...s, perfCompetencies };
    }
    const id = `cmp-${s.nextCompetency}`;
    return { ...s, nextCompetency: s.nextCompetency + 1,
      perfCompetencies: [...s.perfCompetencies, { ...c, id }] };
  }
  if (a.type === "comp-remove") {
    return { ...s, perfCompetencies: s.perfCompetencies.filter((c) =>
      c.id !== a.id) };
  }
  return { ...s, nextAssessment: s.nextAssessment + 1,
    perfAssessments: [...s.perfAssessments, { id: s.nextAssessment,
      employeeId: a.employeeId, competencyId: a.competencyId,
      kind: a.kind, level: a.level, by: a.by, on: a.at }] };
}
