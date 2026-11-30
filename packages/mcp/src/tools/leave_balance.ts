import { TOOL_POLICY } from "../contract";
import { ANNOTATIONS, done, noExtras, type ToolDef } from "./types";

export const leaveBalance: ToolDef = {
  descriptor: { name: "leave_balance",
    description: `Your annual leave balance, in days. ` +
      TOOL_POLICY.leave_balance.reads,
    inputSchema: { type: "object", additionalProperties: false,
      properties: {} },
    annotations: ANNOTATIONS },
  run(args, { ctx, backend }) {
    noExtras(args, []);
    const b = backend.leaveBalance(ctx.personId);
    if (b === null) return done("No annual leave balance is on file.",
      null);
    return done(`${b.availableDays} days of annual leave are available.`,
      { year: b.year, accruedDays: b.accruedDays, takenDays: b.takenDays,
        pendingDays: b.pendingDays, availableDays: b.availableDays,
        asOf: backend.asOf() });
  },
};
