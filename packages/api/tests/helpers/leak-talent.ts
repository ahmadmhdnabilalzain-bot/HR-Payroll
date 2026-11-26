import type { TalentSeeded } from "./seed-talent";

type Role = "owner" | "hr" | "manager" | "employee";

/** `{id}` kinds of Plan 10's GET routes (null: no id in the path). */
export const TALENT_ID_KIND: Record<string, string | null> = {
  getTalentSettings: null,
  listRatingScales: null,
};

/** Query strings Plan 10's GET routes need. */
export const TALENT_QUERY: Record<string, string> = {};

/** Talent kind to the `TalentSeeded` field holding its fixture id. */
const FIXTURE: Record<string, keyof TalentSeeded> = {};

export const TALENT_KINDS = Object.keys(FIXTURE);

export function talentIdFor(kind: string, t: TalentSeeded): string {
  const key = FIXTURE[kind];
  if (key === undefined) throw new Error(`no talent fixture for ${kind}`);
  return t[key] as string;
}

/** Who may open each talent fixture (others get 404). */
export function talentVisible(role: Role, _kind: string): boolean {
  return role === "owner" || role === "hr";
}

/** Values only owner and hr may receive. */
export function talentSentinels(_t: TalentSeeded): string[] {
  return [];
}

/** GET paths whose owner body must carry the given sentinel. */
export function talentOwnerPaths(_t: TalentSeeded): [string, string][] {
  return [];
}
