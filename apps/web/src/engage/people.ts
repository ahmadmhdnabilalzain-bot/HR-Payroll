import type { DemoData } from "../demo/data/types";
import type { Person } from "../demo/data/people-types";
import type { Audience } from "./types";

/**
 * Who a survey is for and which team an answer is counted with. Pure:
 * the people and their line managers come from the demo's roster.
 */

const here = (p: Person): boolean =>
  p.status === "active" || p.status === "probation";

/** Everyone currently at work (the people who can be asked or thanked). */
export const staffOf = (d: DemoData): Person[] =>
  d.people.people().filter(here);

/** The people an audience names, still at work. */
export function membersOf(d: DemoData, a: Audience): Person[] {
  const all = staffOf(d);
  switch (a.kind) {
    case "company": return all;
    case "department": return all.filter((p) =>
      p.departmentId === a.departmentId);
    case "team": return all.filter((p) => p.id === a.managerId ||
      p.approverId === a.managerId);
  }
}

const nameOf = (d: DemoData, id: string): string =>
  d.people.person(id)?.name.en ?? id;

/** A manager's team, in words. */
export const teamName = (d: DemoData, managerId: string): string =>
  `${nameOf(d, managerId)}'s team`;

/**
 * The group an answer is counted with. A company survey counts by
 * department; a department survey by team (the line manager inside the
 * department, else "<department> leadership"); a team survey is one
 * group, the team.
 */
export function groupOf(d: DemoData, personId: string, a: Audience)
  : string {
  const p = d.people.person(personId);
  if (p === null) return "Unknown";
  if (a.kind === "company") return p.department.en;
  if (a.kind === "team") return teamName(d, a.managerId);
  const boss = d.people.person(p.approverId);
  return boss !== null && boss.departmentId === p.departmentId
    ? teamName(d, boss.id) : `${p.department.en} leadership`;
}

/** The audience in words ("Whole company", "Operations"). */
export function audienceText(d: DemoData, a: Audience): string {
  switch (a.kind) {
    case "company": return "Whole company";
    case "department": return d.people.departments().find((x) =>
      x.id === a.departmentId)?.name.en ?? a.departmentId;
    case "team": return teamName(d, a.managerId);
  }
}
