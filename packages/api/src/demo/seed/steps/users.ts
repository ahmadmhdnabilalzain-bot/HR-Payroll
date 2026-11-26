import type { DemoCompany, DemoEmployee } from "@payroll/demo-data";
import {
  DEMO_PASSWORD,
  idOf,
  loginEmail,
  tokenOf,
  type DemoLogin,
  type LoginName,
  type SeedCtx,
  type SeedStep,
} from "../context";
import { enrolMfa } from "./accounts";
import { headsOf } from "./people";

/**
 * Who each login is: hr heads People and admin; "employee" is the
 * first person with a pending leave request outside that department;
 * "manager" heads the employee's department.
 */
export function loginPeople(demo: DemoCompany)
  : Record<"hr" | "manager" | "employee", DemoEmployee> {
  const heads = headsOf(demo.employees);
  const hr = heads.get("dept-ppl")!;
  const pendingIds = demo.leaveRequests.filter((r) =>
    r.status === "pending").map((r) => r.employeeId);
  const fits = (e: DemoEmployee) => e.departmentId !== "dept-ppl" &&
    e.cases.length === 0 && heads.get(e.departmentId)!.id !== e.id &&
    e.joiningDate < demo.asOf;
  const employee = demo.employees.find((e) => fits(e) &&
    pendingIds.includes(e.id)) ?? demo.employees.find(fits)!;
  return { hr, employee, manager: heads.get(employee.departmentId)! };
}

const NAMES: Record<LoginName, string> = { owner: "Demo Owner",
  approver: "Demo Approver", hr: "Demo HR", manager: "Demo Manager",
  employee: "Demo Employee", viewer: "Demo Viewer (read-only)" };

async function invite(ctx: SeedCtx, n: LoginName,
  role: DemoLogin["role"], e: DemoEmployee | null): Promise<void> {
  const owner = tokenOf(ctx, "owner");
  const body: Record<string, string> = { email: loginEmail(n), role };
  if (e !== null) body.employeeId = idOf(ctx, e.id);
  const inv = await ctx.api.call("inviteUser", owner, ctx.company,
    { body });
  const acc = await ctx.api.call("acceptInvite", null, null, { body: {
    setupToken: inv.setupToken, password: DEMO_PASSWORD,
    displayName: NAMES[n] } });
  ctx.tokens[n] = acc.token;
  ctx.logins[n] = { name: n, email: loginEmail(n), role,
    userId: acc.user.id, employeeId: e?.id ?? null, totpSecret: null };
}

/** Second owner, hr, manager, employee and the read-only viewer. */
export const usersStep: SeedStep = {
  name: "users", at: "2026-09-01T09:00:00.000Z",
  async run(ctx) {
    const p = loginPeople(ctx.demo);
    await invite(ctx, "approver", "owner", null);
    await invite(ctx, "hr", "hr", p.hr);
    await invite(ctx, "manager", "manager", p.manager);
    await invite(ctx, "employee", "employee", p.employee);
    // Read-only by the demo guard (DEMO_READ_ONLY_EMAILS), not a role.
    await invite(ctx, "viewer", "hr", null);
    await enrolMfa(ctx, "approver");
    await enrolMfa(ctx, "hr");
  },
};
