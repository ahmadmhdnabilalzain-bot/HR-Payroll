import type {
  WarningCase,
  WarningCaseCreate,
  WarningCaseStatus,
} from "@payroll/contract";
import { composeLetter } from "@payroll/engine";
import { auditFor } from "../audit/hr-audit";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { employeeInScope } from "../people/employee-scope";
import { dubaiDate } from "../time/dubai";
import { assertMayAct, co, mayRead } from "./access";
import { addEvent, caseRow, toCase, type CaseRow } from "./case-rows";
import { loadWarningSettings } from "./settings";
import { stepOf, suggestionsFor, usedDays } from "./suggestions";

type IdCtx<B = unknown> = ReqCtx<B, unknown, { id: string }>;

export const todayOf = (ctx: ReqCtx): string =>
  dubaiDate(ctx.deps.now());

/** Locks the company's warnings: one counter row per company. */
export async function lockWarnings(ctx: ReqCtx): Promise<number> {
  await ctx.tx.query(
    `INSERT INTO warning_counters (company_id, last_number)
     VALUES ($1, 0) ON CONFLICT (company_id) DO NOTHING`, [co(ctx)]);
  const [r] = await ctx.tx.query<{ last_number: number }>(
    "SELECT last_number FROM warning_counters WHERE company_id = $1 " +
    "FOR UPDATE", [co(ctx)]);
  return r!.last_number;
}

export async function fullCase(ctx: ReqCtx, id: string):
  Promise<WarningCase> {
  const s = await loadWarningSettings(ctx.tx, co(ctx));
  return toCase(ctx.tx, co(ctx), await caseRow(ctx.tx, co(ctx), id),
    s.imposeDays, todayOf(ctx));
}

/** The case when this viewer may read it, else 404. */
export async function readableCase(ctx: IdCtx, lock = false):
  Promise<CaseRow> {
  const r = await caseRow(ctx.tx, co(ctx), ctx.params.id, lock);
  if (!mayRead(ctx, r.employee_id, r.status)) {
    throw new ApiError("NOT_FOUND");
  }
  return r;
}

export async function listWarningCases(ctx: ReqCtx<unknown,
  { employeeId?: string; status?: WarningCaseStatus }>) {
  const q = ctx.query;
  const rows = await ctx.tx.query<CaseRow>(
    `SELECT * FROM warning_cases WHERE company_id = $1
     ORDER BY created_at DESC, id`, [co(ctx)]);
  const s = await loadWarningSettings(ctx.tx, co(ctx));
  const today = todayOf(ctx);
  const items: WarningCase[] = [];
  for (const r of rows) {
    if (!mayRead(ctx, r.employee_id, r.status)) continue;
    if (q.employeeId !== undefined && r.employee_id !== q.employeeId) {
      continue;
    }
    if (q.status !== undefined && r.status !== q.status) continue;
    items.push(await toCase(ctx.tx, co(ctx), r, s.imposeDays, today));
  }
  return { items };
}

export async function getWarningCase(ctx: IdCtx) {
  const r = await readableCase(ctx);
  const s = await loadWarningSettings(ctx.tx, co(ctx));
  return toCase(ctx.tx, co(ctx), r, s.imposeDays, todayOf(ctx));
}

export async function listWarningSuggestions(ctx: ReqCtx<unknown,
  { employeeId?: string }>) {
  const s = await loadWarningSettings(ctx.tx, co(ctx));
  const today = todayOf(ctx);
  const ids = ctx.query.employeeId !== undefined
    ? [(await employeeInScope(ctx.tx, co(ctx), ctx.tenant!,
      ctx.query.employeeId)).id]
    : (await ctx.tx.query<{ id: string }>(
      `SELECT id FROM employees WHERE company_id = $1 AND
       (last_working_date IS NULL OR last_working_date >= $2)
       ORDER BY number`, [co(ctx), today])).map((r) => r.id);
  const items = [];
  for (const id of ids) {
    items.push(...await suggestionsFor(ctx.tx, co(ctx), id, s, today));
  }
  return { items: items.sort((a, b) => a.lastDate.localeCompare(
    b.lastDate) || a.employeeId.localeCompare(b.employeeId)) };
}

interface PersonRow { number: string; full_name: string;
  full_name_ar: string | null; job_title: string }

/** Books or declines a case. HR decides every one; nothing is sent. */
export async function createWarningCase(ctx: ReqCtx<WarningCaseCreate>) {
  const b = ctx.body;
  await assertMayAct(ctx, b.employeeId);
  await employeeInScope(ctx.tx, co(ctx), ctx.tenant!, b.employeeId);
  const last = await lockWarnings(ctx);
  const s = await loadWarningSettings(ctx.tx, co(ctx));
  const today = todayOf(ctx);
  let evidence: string[];
  let threshold = 0;
  let windowDays = 0;
  if (b.ruleId === "manual") {
    evidence = [...new Set(b.evidence ?? [])].sort();
  } else {
    const found = (await suggestionsFor(ctx.tx, co(ctx), b.employeeId, s,
      today)).find((g) => g.ruleId === b.ruleId);
    if (found === undefined) throw new ApiError("WARNING_NO_SUGGESTION");
    evidence = found.facts.map((f) => f.date);
    threshold = found.threshold;
    windowDays = found.windowDays;
  }
  const used = (await usedDays(ctx.tx, co(ctx), b.employeeId))
    .get(b.ruleId) ?? new Set<string>();
  if (evidence.some((d) => used.has(d))) {
    throw new ApiError("WARNING_EVIDENCE_USED");
  }
  const step = await stepOf(ctx.tx, co(ctx), b.employeeId, s, today);
  const n = last + 1;
  await ctx.tx.query(
    "UPDATE warning_counters SET last_number = $2 WHERE company_id = $1",
    [co(ctx), n]);
  const reference = `WRN-${today.slice(0, 4)}-${String(n)
    .padStart(4, "0")}`;
  const [p] = await ctx.tx.query<PersonRow>(
    `SELECT number, full_name, full_name_ar, job_title FROM employees
     WHERE company_id = $1 AND id = $2`, [co(ctx), b.employeeId]);
  const [c] = await ctx.tx.query<{ name: string; name_ar: string | null }>(
    "SELECT name, name_ar FROM companies WHERE id = $1", [co(ctx)]);
  const letter = composeLetter({
    name: { en: p!.full_name, ar: p!.full_name_ar ?? p!.full_name },
    number: p!.number, role: { en: p!.job_title, ar: p!.job_title },
    company: { en: c!.name, ar: c!.name_ar ?? c!.name }, reference,
    on: today, rung: step.rung, nextRung: step.nextRung,
    ladderEnded: step.ended, ruleId: b.ruleId, evidence, windowDays },
  s.templates[step.rung]);
  const declined = b.decision === "decline";
  const id = ctx.deps.newId();
  const at = ctx.deps.now().toISOString();
  await ctx.tx.query(
    `INSERT INTO warning_cases (id, company_id, reference, employee_id,
       rule_id, rung, next_rung, ladder_ended, evidence, threshold,
       window_days, status, booked_on, booked_by, letter_en, letter_ar,
       reason, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11, $12,
       $13, $14, $15, $16, $17, $18)`,
    [id, co(ctx), reference, b.employeeId, b.ruleId, step.rung,
      step.nextRung, step.ended, JSON.stringify(evidence), threshold,
      windowDays, declined ? "declined" : "booked", today, ctx.user!.id,
      letter.en, letter.ar, declined ? b.reason ?? "" : "", at]);
  await addEvent(ctx.tx, co(ctx), id, ctx.deps.newId,
    declined ? "declined" : "booked", today, ctx.user!.id, at);
  await auditFor(ctx, "warning-case", declined ? "warning.declined"
    : "warning.booked", id, { warningRef: reference, ruleId: b.ruleId,
    rung: step.rung });
  return fullCase(ctx, id);
}
