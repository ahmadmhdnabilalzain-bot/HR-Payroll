import type { RoleProfile } from "../../demo/data/grades-types";

/** The job families on the roster, by id, with their names. A family is
 * a role's department (departmentId), so the list comes from the roles. */
export function familiesOf(roles: readonly RoleProfile[]):
  { id: string; name: string }[] {
  const seen = new Map<string, string>();
  for (const r of roles) {
    if (!seen.has(r.departmentId)) seen.set(r.departmentId,
      r.departmentText);
  }
  return [...seen].map(([id, name]) => ({ id, name }));
}
