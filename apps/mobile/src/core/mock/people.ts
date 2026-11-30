import {
  employeeById, homeRolePersonas, type HomeRole,
} from "@payroll/demo-data";
import { ApiError } from "../api";
import type { Person, RoleId } from "../views";
import { biOf, nameBi, titleOfEmployee } from "./bi";
import type { MockCtx } from "./ctx";

const SEAT: Partial<Record<HomeRole, RoleId>> = { employee: "employee",
  manager: "manager", hr: "hr", gm: "gm" };

const ROLE_WORD: Record<RoleId, string> = { employee: "Employee",
  manager: "Team manager", hr: "HR manager", gm: "General manager" };

/** Employee id to seat for the four phone roles (IT is skipped). */
export function phoneRoles(c: Parameters<typeof homeRolePersonas>[0])
  : Map<string, RoleId> {
  const out = new Map<string, RoleId>();
  for (const p of homeRolePersonas(c)) {
    const seat = SEAT[p.role];
    if (seat !== undefined) out.set(p.employeeId, seat);
  }
  return out;
}

const ORDER: RoleId[] = ["employee", "manager", "hr", "gm"];

export function listPeople(ctx: MockCtx): Person[] {
  const all = [...ctx.roles.keys()].map((id) => personOf(ctx, id));
  return all.sort((a, b) => ORDER.indexOf(a.role) - ORDER.indexOf(b.role));
}

/** The person, or NOT_FOUND for an id that is not a phone user. */
export function personOf(ctx: MockCtx, id: string): Person {
  const role = ctx.roles.get(id);
  if (role === undefined) throw new ApiError("NOT_FOUND", id);
  const e = employeeById(ctx.c, id);
  return { id: e.id, name: nameBi(ctx.c, id), role,
    title: titleOfEmployee(ctx.c, id), roleWord: biOf(ROLE_WORD[role]) };
}

/** The seat of a known person; throws NOT_FOUND otherwise. */
export const roleOf = (ctx: MockCtx, id: string): RoleId =>
  personOf(ctx, id).role;

/** Fails with NOT_ALLOWED unless the person holds one of the seats. */
export function requireRole(ctx: MockCtx, id: string,
  allowed: readonly RoleId[]): RoleId {
  const role = roleOf(ctx, id);
  if (!allowed.includes(role)) {
    throw new ApiError("NOT_ALLOWED", `${id} is ${role}`);
  }
  return role;
}
