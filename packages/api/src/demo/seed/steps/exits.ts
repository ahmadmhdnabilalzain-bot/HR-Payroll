import { count, idOf, tokenOf, type SeedStep } from "../context";

/** Notice day for the leaver: 30 days' notice ends on 15 October. */
export const LEAVER_NOTICE_DATE = "2026-09-15";

/**
 * The leaver resigns; the second owner approves (the exit sets the
 * last working day from the engine's notice rules). The settlement is
 * computed with the October run; clearance tasks stay open.
 */
export const exitStep: SeedStep = {
  name: "exit", at: "2026-09-15T05:00:00.000Z",
  async run(ctx) {
    for (const e of ctx.demo.employees.filter((x) =>
      x.cases.includes("leaver"))) {
      const x = await ctx.api.call("createExit", tokenOf(ctx, "hr"),
        ctx.company, { body: { employeeId: idOf(ctx, e.id),
          kind: "resignation", noticeGivenDate: LEAVER_NOTICE_DATE,
          agreedNoticeDays: 30, reason: "Relocating (demo)" } });
      await ctx.api.call("decideExit", tokenOf(ctx, "approver"),
        ctx.company, { params: { id: x.id }, body: { approve: true } });
      ctx.ids.set(`exit-${e.id}`, x.id);
      count(ctx, "exits");
    }
  },
};

/** After the run: the settlement from the engine, on the exit. */
export const settlementStep: SeedStep = {
  name: "exit-settlement", at: "2026-10-28T08:00:00.000Z",
  async run(ctx) {
    for (const s of ctx.demo.payRun.settlements) {
      await ctx.api.call("computeExitSettlement", tokenOf(ctx, "hr"),
        ctx.company, { params: { id: idOf(ctx, `exit-${s.employeeId}`) },
          body: { unusedLeaveDays: s.unusedLeaveDays,
            serviceUnpaidLeaveDays: 0 } });
    }
  },
};
