import type { PayCorrection, PayCorrectionSummary } from "@payroll/contract";
import { cancelRequest } from "../approvals/requests";
import { BinaryReply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { toCsv } from "../http/csv";
import { closeCorrection } from "./subject";
import {
  CORRECTION_SELECT,
  fullView,
  loadCorrection,
  summaryOf,
  type CorrectionRowDb,
} from "./view";

type IdCtx = ReqCtx<unknown, unknown, { id: string }>;

export async function listCorrections(ctx: ReqCtx<unknown,
  { payRunId?: string }>): Promise<{ items: PayCorrectionSummary[] }> {
  const c = ctx.tenant!.companyId;
  const q = ctx.query.payRunId;
  const rows = await ctx.tx.query<CorrectionRowDb>(`${CORRECTION_SELECT}
    WHERE c.company_id = $1 AND ($2::uuid IS NULL OR c.original_run_id = $2)
    ORDER BY c.created_at DESC, c.id`, [c, q ?? null]);
  const items: PayCorrectionSummary[] = [];
  for (const r of rows) items.push(await summaryOf(ctx.tx, ctx.deps, c, r));
  return { items };
}

export async function getCorrection(ctx: IdCtx): Promise<PayCorrection> {
  const c = ctx.tenant!.companyId;
  return fullView(ctx.tx, ctx.deps, c,
    await loadCorrection(ctx.tx, c, ctx.params.id));
}

export async function cancelCorrection(ctx: IdCtx): Promise<PayCorrection> {
  const c = ctx.tenant!.companyId;
  const r = await loadCorrection(ctx.tx, c, ctx.params.id, true);
  if (r.status !== "pending") throw new ApiError("CORRECTION_NOT_PENDING");
  if (r.approval_id !== null) await cancelRequest(ctx, r.approval_id);
  await closeCorrection(ctx, r.id, "cancelled");
  return fullView(ctx.tx, ctx.deps, c, await loadCorrection(ctx.tx, c, r.id));
}

/** One row per changed line plus a settlement row; no second SIF. */
export function deltaCsv(x: PayCorrection, numbers: Map<string, string>)
  : string {
  const rows = x.rows.flatMap((r) => {
    const n = numbers.get(r.employeeId) ?? "";
    return [...r.lines.map((l) => [n, r.employeeName, l.code, l.before,
      l.after, l.delta]),
    ...(r.settlementDelta === null || r.settlementDelta === "0.00" ? []
      : [[n, r.employeeName, "settlement", null, null, r.settlementDelta]])];
  });
  return toCsv(x.recoveryNote, ["employee_number", "employee_name", "item",
    "before", "after", "difference"], rows);
}

export async function downloadDelta(ctx: IdCtx): Promise<BinaryReply> {
  const x = await getCorrection(ctx);
  const rows = await ctx.tx.query<{ id: string; number: string }>(
    `SELECT id, number FROM employees WHERE company_id = $1
       AND id = ANY ($2::uuid[])`,
    [ctx.tenant!.companyId, x.rows.map((r) => r.employeeId)]);
  const text = deltaCsv(x, new Map(rows.map((r) => [r.id, r.number])));
  const ym = `${x.period.year}-${String(x.period.month).padStart(2, "0")}`;
  return new BinaryReply(new TextEncoder().encode(text),
    "text/csv; charset=utf-8", `correction-${ym}-${x.id.slice(0, 8)}.csv`);
}
