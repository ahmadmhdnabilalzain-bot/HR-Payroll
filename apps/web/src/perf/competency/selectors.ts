import type { Pair } from "../switches/words";
import type { Assessment, CompetencySlice, Level } from "./state";

/**
 * Pure readers of the competency slice. The expected level needs a
 * person's grade and job family, which live in the grades data, so the
 * selectors take the slice with `grades` beside it. A screen passes
 * `{ ...state, grades: data.grades }`. Nothing here reads a clock.
 */
export interface GradeLookup {
  of(employeeId: string): { grade: number } | null;
  roleOf(employeeId: string): { departmentId: string } | null;
}

export type CompetencyState = CompetencySlice & { grades: GradeLookup };

/** The competencies a page can offer (the appraisal form and the career
 * lattice read this). */
export function competencyOptions(s: Pick<CompetencySlice,
  "perfCompetencies">): { id: string; name: Pair }[] {
  return s.perfCompetencies.map((c) => ({ id: c.id, name: c.name }));
}

/** The level expected of a person for a competency, or null when there
 * is no competency, no grade or no rule. A rule for the person's own job
 * family beats a rule for every family. When several rules match, the
 * highest level wins. */
export function expectedLevelFor(s: CompetencyState, employeeId: string,
  competencyId: string): number | null {
  const c = s.perfCompetencies.find((x) => x.id === competencyId);
  const grade = s.grades.of(employeeId)?.grade;
  if (c === undefined || grade === undefined) return null;
  const family = s.grades.roleOf(employeeId)?.departmentId ?? null;
  const inBand = c.expected.filter((r) => r.gradeFrom <= grade &&
    grade <= r.gradeTo);
  const own = inBand.filter((r) => r.familyId !== null &&
    r.familyId === family);
  const used = own.length > 0 ? own : inBand.filter((r) =>
    r.familyId === null);
  if (used.length === 0) return null;
  return Math.max(...used.map((r) => r.level));
}

/** The newest of a list: by date, then by id. */
function newest(list: readonly Assessment[]): Assessment | null {
  return list.reduce<Assessment | null>((best, x) => best === null ||
    x.on > best.on || (x.on === best.on && x.id > best.id) ? x : best, null);
}

/** The assessment that counts for a person and a competency: the newest
 * manager assessment if there is one, else the newest self assessment. */
export function assessedFor(s: Pick<CompetencySlice, "perfAssessments">,
  employeeId: string, competencyId: string): Assessment | null {
  const mine = s.perfAssessments.filter((x) =>
    x.employeeId === employeeId && x.competencyId === competencyId);
  return newest(mine.filter((x) => x.kind === "manager")) ??
    newest(mine.filter((x) => x.kind === "self"));
}

/** Expected minus the assessed level: positive is a gap (below the
 * expected level). Null when either figure is missing. */
export function gapFor(s: CompetencyState, employeeId: string,
  competencyId: string): number | null {
  const expected = expectedLevelFor(s, employeeId, competencyId);
  const got = assessedFor(s, employeeId, competencyId);
  if (expected === null || got === null) return null;
  return expected - got.level;
}

export interface PersonGapRow { competencyId: string; name: Pair;
  expected: number | null; assessed: Level | null;
  kind: Assessment["kind"] | null; gap: number | null }

/** One row per competency, for one person (the assess and gap pages). */
export function personGaps(s: CompetencyState, employeeId: string):
  PersonGapRow[] {
  return s.perfCompetencies.map((c) => {
    const got = assessedFor(s, employeeId, c.id);
    return { competencyId: c.id, name: c.name,
      expected: expectedLevelFor(s, employeeId, c.id),
      assessed: got?.level ?? null, kind: got?.kind ?? null,
      gap: gapFor(s, employeeId, c.id) };
  });
}

export interface TeamGapRow { competencyId: string; name: Pair;
  /** People with a figure (an expected level and an assessment). */
  figures: number;
  /** People whose gap is above zero. */
  withGap: number;
  /** Null when nobody has a figure. */
  averageGap: number | null }

/** Per competency, across a list of people: how many have a gap and the
 * average gap. Only people with a figure count. */
export function teamGaps(s: CompetencyState,
  employeeIds: readonly string[]): TeamGapRow[] {
  return s.perfCompetencies.map((c) => {
    const gaps = employeeIds.map((id) => gapFor(s, id, c.id))
      .filter((g): g is number => g !== null);
    const sum = gaps.reduce((a, b) => a + b, 0);
    return { competencyId: c.id, name: c.name, figures: gaps.length,
      withGap: gaps.filter((g) => g > 0).length,
      averageGap: gaps.length === 0 ? null : sum / gaps.length };
  });
}

/** The newest assessment of one kind for a person and a competency: what
 * the assess page shows beside each kind. */
export function latestOfKind(s: Pick<CompetencySlice, "perfAssessments">,
  employeeId: string, competencyId: string, kind: Assessment["kind"]):
  Assessment | null {
  return newest(s.perfAssessments.filter((x) => x.employeeId ===
    employeeId && x.competencyId === competencyId && x.kind === kind));
}
