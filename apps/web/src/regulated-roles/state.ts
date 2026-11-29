import type { Role } from "../demo/state";

/**
 * Sign-off on a role's record in the regulated-role register (insurer
 * module `regulated-roles`). Sign-off means one thing: the General
 * manager has looked at the record as entered and it is complete as
 * entered. It is not an approval of the person and not a check of the
 * record's contents. Append-only like the other slices: each step names
 * who, their role and the demo's date, and has an undo.
 */
export interface RoleSignoff {
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  on: string;
}

/**
 * A change to the list of roles the company keeps records for, made
 * in Setup: a role added or taken off. Append-only: who, their role and
 * the demo's date, and an undo that marks the change undone.
 */
export interface RoleListEdit extends RoleSignoff {
  id: number;
  kind: "add" | "remove";
  roleId: string;
  what: string;
  undone: boolean;
}

export interface RegRoleSlice {
  /** Role id to its sign-off. */
  regRoleSignoffs: Record<string, RoleSignoff>;
  /** Changes to the role list, newest first. */
  regRoleEdits: RoleListEdit[];
  nextRegRoleEdit: number;
}

export type RegRoleAction =
  | { type: "regrole-signoff"; roleId: string; signoff: RoleSignoff }
  | { type: "regrole-unsign"; roleId: string }
  | { type: "regrole-list"; edit: Omit<RoleListEdit, "id" | "undone"> }
  | { type: "regrole-list-undo"; id: number };

export const REGROLE_INITIAL: RegRoleSlice = { regRoleSignoffs: {},
  regRoleEdits: [], nextRegRoleEdit: 1 };

export function reduceRegRole<S extends RegRoleSlice>(s: S,
  a: RegRoleAction): S {
  switch (a.type) {
    case "regrole-list":
      return { ...s, nextRegRoleEdit: s.nextRegRoleEdit + 1,
        regRoleEdits: [{ ...a.edit, id: s.nextRegRoleEdit,
          undone: false }, ...s.regRoleEdits] };
    case "regrole-list-undo":
      return { ...s, regRoleEdits: s.regRoleEdits.map((e) =>
        e.id === a.id ? { ...e, undone: true } : e) };
    case "regrole-signoff":
      return s.regRoleSignoffs[a.roleId] !== undefined ? s
        : { ...s, regRoleSignoffs: { ...s.regRoleSignoffs,
          [a.roleId]: a.signoff } };
    case "regrole-unsign": {
      if (s.regRoleSignoffs[a.roleId] === undefined) return s;
      const { [a.roleId]: _gone, ...rest } = s.regRoleSignoffs;
      return { ...s, regRoleSignoffs: rest };
    }
  }
}
