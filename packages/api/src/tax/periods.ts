import type { z } from "zod";
import type { VatPeriodView } from "@payroll/contract";
import {
  packParamsView,
  VAT_PACKS,
  vatPeriods,
  vatReturnDue,
} from "@payroll/engine";
import type { ReqCtx } from "../http/context";
import { requireVatProfile } from "./profile";

type PeriodView = z.infer<typeof VatPeriodView>;

const DUE_KEY = "returnDueDaysAfterPeriodEnd";

function dueRule(onDate: string) {
  const p = packParamsView(VAT_PACKS, onDate).find((x) => x.key === DUE_KEY);
  return { status: p?.status ?? "unsourced", sourceNote: p?.sourceNote ??
    null };
}

/**
 * The company's own calendar (Ruling 12) with due dates rolled past
 * weekends and the profile's holidays, and each period's return.
 */
export async function listPeriods(ctx: ReqCtx<unknown, { from: string;
  to: string }>): Promise<{ items: PeriodView[] }> {
  const c = ctx.tenant!.companyId;
  const p = await requireVatProfile(ctx.tx, c);
  const periods = vatPeriods(p.firstPeriodStart, p.periodMonths,
    ctx.query.from, ctx.query.to);
  const rows = await ctx.tx.query<{ id: string; period_start: string;
    status: "draft" | "marked-filed" }>(
    "SELECT id, period_start, status FROM vat_returns WHERE company_id = $1",
    [c]);
  const byStart = new Map(rows.map((r) => [r.period_start, r]));
  return { items: periods.map((x) => {
    const due = vatReturnDue(x.end, p.holidays).value;
    const r = byStart.get(x.start);
    return { start: x.start, end: x.end, dueDate: due.dueDate,
      rolled: due.rolled, returnId: r?.id ?? null,
      status: r?.status ?? "open", dueRule: dueRule(x.end) };
  }) };
}
