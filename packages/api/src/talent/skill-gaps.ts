import type { SkillGap } from "@payroll/contract";

/**
 * One gap per required skill whose confirmed level is missing or
 * lower, in `required` order. Higher value means higher level. Pure:
 * compares recorded levels only, scores nobody.
 */
export function skillGaps(required: { skillId: string; level: number }[],
  confirmed: Map<string, number>): SkillGap[] {
  const out: SkillGap[] = [];
  for (const r of required) {
    const have = confirmed.get(r.skillId);
    if (have === undefined || have < r.level) {
      out.push({ skillId: r.skillId, required: r.level,
        confirmed: have ?? null });
    }
  }
  return out;
}
