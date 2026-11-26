import type { App } from "../../src/http/context";
import type { Seeded } from "./seed";
import { addMember } from "./seed-hr";
import { must } from "./seed-talent";
import { call, type Clock } from "./test-app";

type Ctx = { app: App; clock: Clock };

export interface CrowdGroup {
  departmentId: string;
  tokens: string[];
  employeeIds: string[];
}

let next = 0;

/**
 * Departments of the given sizes, each person an employee with an
 * employee login. Returns the department ids and session tokens.
 */
export async function seedCrowd(ctx: Ctx, s: Seeded,
  groups: { department: string; size: number }[]): Promise<CrowdGroup[]> {
  const by = (method: string, path: string, body: unknown) =>
    call(ctx.app, s.owner.token, s.companyId, method, path, body);
  const out: CrowdGroup[] = [];
  for (const g of groups) {
    const d = await must(by("POST", "/v1/departments",
      { name: g.department }), 201);
    const group: CrowdGroup = { departmentId: d.id, tokens: [],
      employeeIds: [] };
    for (let i = 0; i < g.size; i++) {
      const n = ++next;
      const e = await must(by("POST", "/v1/employees", { number: `C-${n}`,
        fullName: `Crowd ${g.department} ${i}`, jobTitle: "Clerk",
        nationality: "IN", workerClass: "expat-full-time",
        joiningDate: "2020-01-01", departmentId: d.id }), 201);
      const u = await addMember(ctx, s,
        `crowd${n}.${s.companyId.slice(-4)}@example.com`, "employee", e.id);
      group.tokens.push(u.token);
      group.employeeIds.push(e.id);
    }
    out.push(group);
  }
  return out;
}
