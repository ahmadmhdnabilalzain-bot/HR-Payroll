import { lapsed, type LearnView } from "./model";
import type { Scope } from "./types";

/**
 * Who an assignment reaches, pure: one person, a team (the people who
 * report to one manager) or the whole company (HR and the General
 * manager only; the check refuses anyone else). People who have left
 * are never included.
 */
export const teamOf = (view: LearnView, leadId: string): string[] =>
  view.people.filter((p) => p.approverId === leadId).map((p) => p.id);

/** Managers with at least one report, by name (for HR's team choice). */
export function leads(view: LearnView, lang: "en" | "ar"):
  { id: string; name: string }[] {
  const ids = new Set(view.people.map((p) => p.approverId));
  return view.people.filter((p) => ids.has(p.id)).map((p) =>
    ({ id: p.id, name: p.name[lang] }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function targetsOf(view: LearnView, scope: Scope, personId: string,
  leadId: string): string[] {
  if (scope === "company") return view.people.map((p) => p.id);
  if (scope === "team") return teamOf(view, leadId);
  return personId === "" ? [] : [personId];
}

/** How many person-and-course pairs an assignment would really add (a
 * person already on a course in date is left as they are). */
export function newPairs(view: LearnView, courseIds: readonly string[],
  personIds: readonly string[]): number {
  let n = 0;
  for (const c of courseIds) {
    for (const p of personIds) {
      const old = view.enrol(p, c);
      if (old === undefined || lapsed(old, view.asOf)) n += 1;
    }
  }
  return n;
}

