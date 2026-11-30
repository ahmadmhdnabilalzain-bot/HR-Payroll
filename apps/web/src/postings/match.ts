import { skillsOf, type SkillId } from "./skills";

/**
 * The match rule, pure. A person scores up to 100 against an open
 * requisition: 40 for the same job, 15 for each skill the two jobs
 * share (at most 3, so 45), 15 for the same department. Nothing else is
 * read: not age, nationality, pay or anything about the person beyond
 * the last role they held. It is a suggestion for HR to act on.
 */
export const POINTS = { sameJob: 40, perSkill: 15, maxSkills: 3,
  sameDept: 15 } as const;

export interface Target { jobKey: string; departmentId: string }

export interface Candidate extends Target {
  /** "pool": the talent pool. "alumni": a former employee. */
  source: "pool" | "alumni";
  id: string;
  name: string;
  /** The last role, in words. */
  roleText: string;
}

export interface Breakdown {
  sameJob: number;
  shared: SkillId[];
  skills: number;
  sameDept: number;
}

export interface Scored { who: Candidate; score: number;
  parts: Breakdown }

export function scoreOne(t: Target, who: Candidate): Scored {
  const want = skillsOf(t.jobKey, t.departmentId);
  const shared = skillsOf(who.jobKey, who.departmentId)
    .filter((x) => want.includes(x));
  const parts: Breakdown = {
    sameJob: who.jobKey === t.jobKey ? POINTS.sameJob : 0,
    shared,
    skills: Math.min(shared.length, POINTS.maxSkills) * POINTS.perSkill,
    sameDept: who.departmentId === t.departmentId ? POINTS.sameDept : 0,
  };
  return { who, parts, score: Math.min(100, parts.sameJob + parts.skills +
    parts.sameDept) };
}

/** Everyone with at least one shared signal, best first, then by name. */
export const rank = (t: Target, people: readonly Candidate[]): Scored[] =>
  people.map((p) => scoreOne(t, p)).filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score ||
      a.who.name.localeCompare(b.who.name));
