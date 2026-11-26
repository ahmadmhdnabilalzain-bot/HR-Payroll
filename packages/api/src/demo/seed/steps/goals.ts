import { DEMO_LABELS, type DemoGoal } from "@payroll/demo-data";
import { count, idOf, tokenOf, type SeedCtx, type SeedStep } from "../context";

const en = (k: string) =>
  DEMO_LABELS.en[k as keyof typeof DEMO_LABELS.en] ?? k;

/** Progress as a whole percent of the target, at most 100. */
export function progressOf(g: DemoGoal): number {
  return Math.min(100, Math.round(g.actual * 100 / g.target));
}

async function goal(ctx: SeedCtx, g: DemoGoal): Promise<void> {
  const hr = tokenOf(ctx, "hr");
  const r = await ctx.api.call("createGoal", hr, ctx.company, { body: {
    title: en(g.titleKey),
    ...(g.employeeId === null ? {} : { employeeId: idOf(ctx,
      g.employeeId) }),
    measure: en(`unit.${g.unit}`), target: String(g.target),
    dueDate: g.dueOn } });
  await ctx.api.call("addGoalCheckIn", hr, ctx.company, { params:
    { id: r.id }, body: { progress: progressOf(g) } });
  ctx.ids.set(g.id, r.id);
  count(ctx, "goals");
}

/** Department and personal goals, each with one check-in. */
export const goalsStep: SeedStep = {
  name: "goals", at: "2026-09-03T06:00:00.000Z",
  async run(ctx) {
    for (const g of ctx.demo.goals) await goal(ctx, g);
  },
};

/** A few open tasks for hr and the employee. */
export const tasksStep: SeedStep = {
  name: "tasks", at: "2026-11-02T07:00:00.000Z",
  async run(ctx) {
    const hr = tokenOf(ctx, "hr");
    const items: [string, "hr" | "employee", string[]][] = [
      ["Renew the trade licence (demo)", "hr", ["Collect documents",
        "Pay the renewal fee"]],
      ["Book Emirates ID renewal appointments", "hr", ["Check expiries"]],
      ["Complete the information security course", "employee",
        ["Watch the video", "Pass the quiz"]],
    ];
    for (const [title, who, checklist] of items) {
      await ctx.api.call("createTask", hr, ctx.company, { body: { title,
        assigneeUserId: ctx.logins[who]!.userId, dueDate: "2026-11-30",
        checklist } });
      count(ctx, "tasks");
    }
  },
};
