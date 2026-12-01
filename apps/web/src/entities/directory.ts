import { GROUP_EMPLOYEES, entityOf } from "./data";
import { placeOf } from "./pay";
import { scopeOf } from "./state";
import {
  MAIN_ENTITY,
  type Bi,
  type EntitiesState,
  type Entity,
  type GroupEmployee,
} from "./types";

/**
 * Who in the group a viewer can write to: the 14 people of the other
 * entities, each with the entity they sit in today. Names, jobs and
 * entities only: never pay or personal data, and no presence word
 * (attendance is not shown across entities). Pure; nothing here reads
 * a clock, the date comes in.
 */
type Moves = Pick<EntitiesState, "moves">;
export type Lang = "en" | "ar";

export interface DirEntry {
  id: string;
  name: Bi;
  job: Bi;
  entityId: string;
  entityName: Bi;
}

/** A viewer's seat as the directory reads it. */
export interface Seat {
  role: string;
  readOnly: boolean;
  /** The seat's grants: a limited seat is found by these. */
  seatGrants?: readonly string[];
  entities: Pick<EntitiesState, "groupView" | "moves"> &
    Partial<Pick<EntitiesState, "scopes">>;
}

/** The one entity a seat is limited to, or null for the whole group. */
export const scopedTo = (s: Seat): string | null => scopeOf({
  role: s.role, seatGrants: s.seatGrants ?? [],
  entities: { scopes: s.entities.scopes ?? {} } });

/** May this seat see a group person's name, chats and figures: the
 * whole group for an unlimited seat, only its own entity when limited. */
export const mayReachGroupPerson = (s: Seat, id: string, date: string)
  : boolean => {
  const scope = scopedTo(s);
  if (scope === null || groupPerson(id) === undefined) return true;
  return entityOfPerson(s.entities, id, date)?.id === scope;
};

export const isGroupId = (id: string): boolean => id.startsWith("grp-");

export const groupPerson = (id: string): GroupEmployee | undefined =>
  GROUP_EMPLOYEES.find((g) => g.id === id);

/** The entity a person sits in on a date (the bank for its own). */
export function entityOfPerson(c: Moves, id: string, date: string)
  : Entity | undefined {
  const g = groupPerson(id);
  return entityOf(placeOf(c, id, g?.entityId ?? MAIN_ENTITY,
    g?.costCentre ?? "", date).entityId);
}

/** The group people, each in their current entity. */
export function groupDirectory(c: Moves, date: string): DirEntry[] {
  return GROUP_EMPLOYEES.flatMap((g) => {
    const e = entityOfPerson(c, g.id, date);
    return e === undefined ? [] : [{ id: g.id, name: g.name,
      job: g.job, entityId: e.id, entityName: e.name }];
  });
}

/** Who may start a chat with a colleague of another entity: not the IT
 * manager (they see only chats they are in) and not the chairman's
 * read-only board (it reads only); never while Group view is off. */
export const mayStartAcross = (s: Seat): boolean =>
  s.entities.groupView && !s.readOnly && s.role !== "it";

/** The people the viewer may start a chat with across entities. */
export const directoryFor = (s: Seat, date: string): DirEntry[] => {
  if (!mayStartAcross(s)) return [];
  return groupDirectory(s.entities, date).filter((e) =>
    mayReachGroupPerson(s, e.id, date));
};

export type Scope = "all" | "mine" | "other";

/** "mine" keeps the bank's own entity, "other" the rest. */
export const inScope = (e: DirEntry, scope: Scope): boolean =>
  scope === "all" || (scope === "mine") === (e.entityId === MAIN_ENTITY);

/** Every word must match the name, job or entity (either language). */
export function matchesEntry(e: DirEntry, q: string): boolean {
  const hay = [e.name.en, e.name.ar, e.job.en, e.job.ar, e.entityName.en,
    e.entityName.ar].join(" ").toLowerCase();
  return q.trim().toLowerCase().split(/\s+/).filter(Boolean)
    .every((w) => hay.includes(w));
}

interface Named { employee(id: string): { name: Bi } }

/** A person's name: a group person from the group list, anyone else
 * from the company's people (data.employee throws for a group id). */
export function personName(d: Named, id: string, lang: Lang): string {
  const g = groupPerson(id);
  return g !== undefined ? g.name[lang] : d.employee(id).name[lang];
}
