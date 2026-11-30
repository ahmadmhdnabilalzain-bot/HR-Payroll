import type { Person } from "../demo/data/people-types";

/**
 * Who a news item or a page is for (COM-012). Four kinds: everyone, a
 * department, a location (the branch) or a role (the job title). The
 * value is the department id, the branch name or the job title as the
 * people file holds it. Matching is exact and reads only the viewer's
 * own seat and person: nobody is told an audience they are not in.
 */
export type AudienceKind = "all" | "department" | "location" | "role";

export interface Audience {
  kind: AudienceKind;
  /** "" for everyone. */
  value: string;
}

/** What an audience is matched against: one person's file. */
export interface Viewer {
  departmentId: string;
  location: string;
  role: string;
}

export const EVERYONE: Audience = { kind: "all", value: "" };

export const KINDS: readonly AudienceKind[] = ["all", "department",
  "location", "role"];

export const viewerOf = (p: Person): Viewer => ({
  departmentId: p.departmentId, location: p.branch.en, role: p.role.en });

/** True when the viewer is in the audience. No person: nobody. */
export function matches(a: Audience, v: Viewer | null): boolean {
  if (a.kind === "all") return true;
  if (v === null) return false;
  switch (a.kind) {
    case "department": return v.departmentId === a.value;
    case "location": return v.location === a.value;
    case "role": return v.role === a.value;
  }
}

/** An audience other than everyone must name its department, place or
 * role. */
export const audienceOk = (a: Audience): boolean =>
  a.kind === "all" ? a.value === "" : a.value.trim() !== "";

export const sameAudience = (a: Audience, b: Audience): boolean =>
  a.kind === b.kind && a.value === b.value;

export interface Choice { value: string; en: string; ar: string }

/** The departments, locations and roles the people file holds. */
export function choicesOf(people: readonly Person[], kind: AudienceKind)
  : Choice[] {
  const seen = new Map<string, Choice>();
  for (const p of people) {
    if (kind === "all") break;
    const c: Choice = kind === "department"
      ? { value: p.departmentId, en: p.department.en, ar: p.department.ar }
      : kind === "location"
        ? { value: p.branch.en, en: p.branch.en, ar: p.branch.ar }
        : { value: p.role.en, en: p.role.en, ar: p.role.ar };
    if (!seen.has(c.value)) seen.set(c.value, c);
  }
  return [...seen.values()].sort((x, y) => x.en.localeCompare(y.en));
}
