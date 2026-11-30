import { TOOL_POLICY } from "../contract";
import { money } from "../policy";
import { ANNOTATIONS, done, noExtras, type ToolDef } from "./types";

export const openApprovals: ToolDef = {
  descriptor: { name: "open_approvals",
    description: TOOL_POLICY.open_approvals.reads,
    inputSchema: { type: "object", additionalProperties: false,
      properties: {} },
    annotations: ANNOTATIONS },
  run(args, { ctx, backend }) {
    noExtras(args, []);
    const names = new Map(backend.people().map((p) => [p.id, p.name.en]));
    const items = backend.approvals(ctx.personId).map((a) => ({
      id: a.id, kind: a.kind, title: a.title, requestedOn: a.requestedOn,
      from: a.employeeId === null ? null : names.get(a.employeeId) ?? null,
      ...(a.amountFils === null ? {}
        : { amount: money(a.amountFils, ctx) }) }));
    const masked = ctx.hideAmounts && items.some((i) => "amount" in i);
    return done(`${items.length} ${items.length === 1 ? "request is" :
      "requests are"} waiting for your decision.`, { items }, masked);
  },
};
