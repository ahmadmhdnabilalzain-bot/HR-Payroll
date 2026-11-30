import {
  explainPayslip, payslipByEmployee, type DemoPayslip,
  type ExplainedLine,
} from "@payroll/demo-data";
import { ApiError } from "../api";
import type {
  ExplainStep, PayslipDetail, PayslipLine, PayslipSummary,
} from "../views";
import { biOf } from "./bi";
import type { MockCtx } from "./ctx";
import { roleOf } from "./people";

const monthOf = (c: MockCtx["c"]): string =>
  `${c.payRun.year}-${String(c.payRun.month).padStart(2, "0")}`;

function summaryOf(ctx: MockCtx, s: DemoPayslip): PayslipSummary {
  return { id: s.id, month: monthOf(ctx.c),
    netFils: String(s.payslip.net),
    status: s.sif.included ? "paid" : "held" };
}

/** The person's own payslip, from the engine's run, never retyped. */
function ownSlip(ctx: MockCtx, id: string): DemoPayslip | null {
  roleOf(ctx, id);
  return payslipByEmployee(ctx.c, id);
}

export function payslipsOf(ctx: MockCtx, id: string): PayslipSummary[] {
  const s = ownSlip(ctx, id);
  return s === null ? [] : [summaryOf(ctx, s)];
}

function linesOf(s: DemoPayslip): PayslipLine[] {
  const p = s.payslip;
  const line = (kind: "earning" | "deduction") =>
    (l: { traceId: string; label: string; amount: bigint })
    : PayslipLine => ({ id: l.traceId, label: biOf(l.label), kind,
      fils: String(l.amount) });
  return [...p.earnings.map(line("earning")),
    ...p.deductions.map(line("deduction")),
    { id: "pay.net", label: biOf("Net pay"), kind: "total",
      fils: String(p.net) }];
}

function stepOf(e: ExplainedLine): ExplainStep {
  return { lineId: e.line.id, title: biOf(e.line.label),
    text: { en: e.text.en, ar: e.text.ar },
    source: e.rules.find((r) => r.source !== null)?.source?.note ?? null };
}

export function payslipOf(ctx: MockCtx, id: string, slipId: string)
  : PayslipDetail {
  const s = ownSlip(ctx, id);
  if (s === null || s.id !== slipId) {
    throw new ApiError("NOT_FOUND", slipId);
  }
  return { ...summaryOf(ctx, s), lines: linesOf(s),
    employer: { en: ctx.c.company.name, ar: ctx.c.company.nameAr },
    explain: explainPayslip(ctx.c, s.id).map(stepOf) };
}
