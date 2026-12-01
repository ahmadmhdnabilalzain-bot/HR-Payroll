import { skillsOf, type SkillId } from "../../postings/skills";

/**
 * Talent pool against an open requisition, pure. A pool member scores
 * up to 75: 15 for each skill the job and the member share (at most 3,
 * so 45), and for the grade 30 on the same grade, 20 one grade apart,
 * 10 two apart and none beyond. A member with no shared skill is not
 * suggested. Skills come from the postings skill table (skillsOf), the
 * same one the postings match reads. It is a suggestion for HR to act on.
 */
export const POINTS = { perSkill: 15, maxSkills: 3, sameGrade: 30,
  gradeStep: 10 } as const;

/** The requisition: what its job asks for, and its grade. */
export interface Need { skills: readonly SkillId[]; grade: number }

/** A pool member: the skills of their last role, and their grade. */
export interface Member {
  personId: string;
  poolId: string;
  skills: readonly SkillId[];
  grade: number;
}

export interface Fit {
  personId: string;
  poolId: string;
  score: number;
  shared: SkillId[];
  /** How many grades apart the member and the requisition are. */
  gradeGap: number;
}

/** The grade points: 30, 20, 10, then nothing. */
export function gradeFit(need: number, grade: number): number {
  const gap = Math.abs(grade - need);
  return Math.max(0, POINTS.sameGrade - gap * POINTS.gradeStep);
}

/** One member against the requisition, or null with no shared skill. */
export function fitOf(need: Need, m: Member): Fit | null {
  const shared = m.skills.filter((x) => need.skills.includes(x));
  if (shared.length === 0) return null;
  const score = Math.min(shared.length, POINTS.maxSkills) * POINTS.perSkill +
    gradeFit(need.grade, m.grade);
  return { personId: m.personId, poolId: m.poolId, score, shared: [...shared],
    gradeGap: Math.abs(m.grade - need.grade) };
}

/** The members of one pool, ranked for the requisition, best first. */
export function rankPool(need: Need, pool: { id: string },
  members: readonly Member[]): Fit[] {
  return members.filter((m) => m.poolId === pool.id).flatMap((m) => {
    const f = fitOf(need, m);
    return f === null ? [] : [f];
  }).sort((a, b) => b.score - a.score || a.gradeGap - b.gradeGap ||
    a.personId.localeCompare(b.personId));
}

/** The skills a requisition asks for (its job, else its department). */
export const needSkills = (jobKey: string, departmentId: string)
  : readonly SkillId[] => skillsOf(jobKey, departmentId);
