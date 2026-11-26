import {
  READINESS_STATEMENT,
  type ReadinessChecklist,
  type ReadinessItemId,
} from "@payroll/contract";
import { verifyChain } from "../audit/audit";
import { ownerAudit } from "../audit/owner-audit";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { listEmployees } from "../people/employees";
import { dubaiDate } from "../time/dubai";
import {
  evaluateReadiness,
  isManual,
  summarise,
  type ReadinessFacts,
} from "./readiness";

function lastClosedMonths(first: { year: number; month: number },
  today: string) {
  const end = Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7)) - 2;
  const start = Math.max(first.year * 12 + first.month - 1, end - 11);
  const out: { year: number; month: number }[] = [];
  for (let i = start; i <= end; i++) {
    out.push({ year: Math.floor(i / 12), month: (i % 12) + 1 });
  }
  return out;
}

async function months(tx: Db, c: string, today: string) {
  const runs = await tx.query<{ year: number; month: number;
    status: string; errors: number | null }>(`SELECT r.year, r.month,
      r.status, (SELECT s.error_count FROM sif_files s
        WHERE s.company_id = r.company_id AND s.pay_run_id = r.id) AS errors
    FROM pay_runs r WHERE r.company_id = $1 AND r.kind = 'regular'
      AND r.status <> 'void' ORDER BY r.year, r.month`, [c]);
  if (runs.length === 0) return [];
  const filings = await tx.query<{ year: number; month: number }>(
    `SELECT year, month FROM filings WHERE company_id = $1
       AND kind = 'wps-salary'`, [c]);
  return lastClosedMonths(runs[0]!, today).map((p) => {
    const r = runs.find((x) => x.year === p.year && x.month === p.month &&
      x.status === "approved");
    return { period: p, approved: r !== undefined,
      sifClean: r !== undefined && r.errors === 0,
      salaryRecorded: filings.some((x) => x.year === p.year &&
        x.month === p.month) };
  });
}

async function active(tx: Db, deps: HandlerDeps, c: string, today: string) {
  const rows = (await listEmployees(tx, deps, c)).filter((e) =>
    e.joiningDate <= today &&
    (e.lastWorkingDate === null || e.lastWorkingDate >= today));
  const figures = new Set((await tx.query<{ employee_id: string }>(
    "SELECT DISTINCT employee_id FROM contract_salaries WHERE company_id = $1",
    [c])).map((r) => r.employee_id));
  const docs = new Set((await tx.query<{ employee_id: string }>(
    `SELECT DISTINCT employee_id FROM evidence_items WHERE company_id = $1
       AND category = 'mohre-contract' AND superseded_by IS NULL`, [c]))
    .map((r) => r.employee_id));
  return rows.map((e) => ({ bankComplete: e.bank !== null &&
    e.labourPersonId !== null, hasContractFigure: figures.has(e.id),
  hasMohreDoc: docs.has(e.id) }));
}

export async function readinessFacts(tx: Db, deps: HandlerDeps, c: string)
  : Promise<ReadinessFacts> {
  const today = dubaiDate(deps.now());
  const [co] = await tx.query<{ e: string | null; r: string | null }>(
    `SELECT wps_employer_id AS e, wps_bank_routing AS r FROM companies
     WHERE id = $1`, [c]);
  const [pack] = await tx.query<{ at: string }>(`SELECT created_at AS at
    FROM inspection_packs WHERE company_id = $1
    ORDER BY created_at DESC LIMIT 1`, [c]);
  const conf = await tx.query<{ item_id: ReadinessItemId;
    evidence_ids: string[]; confirmed_by: string; confirmed_at: string }>(
    `SELECT item_id, array_to_json(evidence_ids) AS evidence_ids,
       confirmed_by, confirmed_at FROM readiness_confirmations
     WHERE company_id = $1`, [c]);
  return { today, wpsEmployerSet: co?.e != null && co?.r != null,
    active: await active(tx, deps, c, today),
    months: await months(tx, c, today),
    chainOk: (await verifyChain(tx, c)).ok,
    lastPackOn: pack === undefined ? null : dubaiDate(new Date(pack.at)),
    confirmations: conf.map((x) => ({ itemId: x.item_id,
      evidenceIds: x.evidence_ids, by: x.confirmed_by, at: x.confirmed_at })),
    currentEvidence: await tx.query(`SELECT id, category FROM evidence_items
      WHERE company_id = $1 AND superseded_by IS NULL`, [c]) };
}

export async function checklist(tx: Db, deps: HandlerDeps, c: string)
  : Promise<ReadinessChecklist> {
  const items = evaluateReadiness(await readinessFacts(tx, deps, c));
  return { asOf: dubaiDate(deps.now()), items, summary: summarise(items),
    statement: READINESS_STATEMENT };
}

export async function getReadiness(ctx: ReqCtx)
  : Promise<ReadinessChecklist> {
  return checklist(ctx.tx, ctx.deps, ctx.tenant!.companyId);
}

export async function confirmItem(ctx: ReqCtx<{ evidenceIds: string[] },
  unknown, { itemId: ReadinessItemId }>): Promise<ReadinessChecklist> {
  const c = ctx.tenant!.companyId;
  if (!isManual(ctx.params.itemId)) throw new ApiError("ITEM_NOT_MANUAL");
  const ids = [...new Set(ctx.body.evidenceIds)];
  const found = await ctx.tx.query(`SELECT 1 FROM evidence_items
    WHERE company_id = $1 AND id = ANY ($2::uuid[])`, [c, ids]);
  if (found.length !== ids.length) throw new ApiError("NOT_FOUND");
  const at = ctx.deps.now().toISOString();
  await ctx.tx.query(`INSERT INTO readiness_confirmations (company_id,
      item_id, evidence_ids, confirmed_by, confirmed_at)
    VALUES ($1, $2, $3::uuid[], $4, $5) ON CONFLICT (company_id, item_id)
    DO UPDATE SET evidence_ids = EXCLUDED.evidence_ids,
      confirmed_by = EXCLUDED.confirmed_by,
      confirmed_at = EXCLUDED.confirmed_at`,
  [c, ctx.params.itemId, `{${ids.join(",")}}`, ctx.user!.id, at]);
  await ownerAudit(ctx.tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "readiness.confirmed", entityType: "readiness-item",
    entityId: null, data: { itemId: ctx.params.itemId,
      count: ids.length } });
  return checklist(ctx.tx, ctx.deps, c);
}
