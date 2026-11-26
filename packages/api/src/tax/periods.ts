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

export function dueRule(onDate: string) {
  const p = packParamsView(VAT_PACKS, onDate).find((x) => x.key === DUE_KEY);
  return { status: p?.status ?? "unsourced", sourceNote: p?.sourceNote ??
    null };
}

interface ReturnRef { id: string; period_start: string; period_end: string;
  status: "draft" | "marked-filed" }

/** A filed return covering any day of the period wins (review I6). */
function returnFor(rows: readonly ReturnRef[], x: { start: string;
  end: string }): ReturnRef | undefined {
  return rows.find((r) => r.status === "marked-filed" &&
    r.period_start <= x.end && r.period_end >= x.start) ??
    rows.find((r) => r.period_start === x.start);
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
  const rows = await ctx.tx.query<ReturnRef>(
    `SELECT id, period_start, period_end, status FROM vat_returns
     WHERE company_id = $1`, [c]);
  return { items: periods.map((x) => {
    const due = vatReturnDue(x.end, p.holidays).value;
    const r = returnFor(rows, x);
    return { start: x.start, end: x.end, dueDate: due.dueDate,
      rolled: due.rolled, returnId: r?.id ?? null,
      status: r?.status ?? "open", dueRule: dueRule(x.end) };
  }) };
}
