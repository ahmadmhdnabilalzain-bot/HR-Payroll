import type {
  ContractSalary,
  ContractSalaryCreate,
  Period,
} from "@payroll/contract";
import type { Fils } from "@payroll/engine";
import { ownerAudit } from "../audit/owner-audit";
import type { Db } from "../db/db";
import { parseAed, toMoney } from "../db/money";
import type { HandlerDeps } from "../deps";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { periodBounds } from "../leave/days";
import { sealerFor, type Sealer } from "../people/employees";

/**
 * Contract salary figures entered by HR (Ruling 6; the MOHRE record is
 * not read). Amounts and the note are sealed with AAD
 * `<companyId>:contract_salaries:<column>:<id>`; the note is never
 * returned.
 */
interface Row {
  id: string;
  employee_id: string;
  basic_enc: string;
  total_enc: string;
  effective_from: string;
  source: ContractSalary["source"];
  created_by: string;
  created_at: string;
}

const TABLE = "contract_salaries";

function amounts(s: Sealer, r: Row): { basic: Fils; total: Fils } {
  return { basic: parseAed(s.open("basic_enc", r.id, r.basic_enc)!),
    total: parseAed(s.open("total_enc", r.id, r.total_enc)!) };
}

function toView(s: Sealer, r: Row): ContractSalary {
  const a = amounts(s, r);
  return { id: r.id, employeeId: r.employee_id, basic: toMoney(a.basic),
    total: toMoney(a.total), effectiveFrom: r.effective_from,
    source: r.source, createdBy: r.created_by, createdAt: r.created_at };
}

async function employeeExists(tx: Db, c: string, id: string) {
  const r = await tx.query("SELECT 1 FROM employees WHERE company_id = $1 " +
    "AND id = $2", [c, id]);
  if (r.length === 0) throw new ApiError("NOT_FOUND");
}

export async function listContractSalaries(ctx: ReqCtx<unknown, unknown,
  { id: string }>): Promise<{ items: ContractSalary[] }> {
  const c = ctx.tenant!.companyId;
  await employeeExists(ctx.tx, c, ctx.params.id);
  const rows = await ctx.tx.query<Row>(`SELECT * FROM contract_salaries
    WHERE company_id = $1 AND employee_id = $2
    ORDER BY effective_from DESC, created_at DESC, id`, [c, ctx.params.id]);
  const s = await sealerFor(ctx.tx, ctx.deps, c, TABLE);
  return { items: rows.map((r) => toView(s, r)) };
}

export async function createContractSalary(ctx: ReqCtx<
  ContractSalaryCreate, unknown, { id: string }>): Promise<ContractSalary> {
  const { tx, deps, body } = ctx;
  const c = ctx.tenant!.companyId;
  await employeeExists(tx, c, ctx.params.id);
  const s = await sealerFor(tx, deps, c, TABLE);
  const id = deps.newId();
  const at = deps.now().toISOString();
  const [row] = await tx.query<Row>(`INSERT INTO contract_salaries (id,
      company_id, employee_id, basic_enc, total_enc, effective_from,
      source, note_enc, created_by, created_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
  [id, c, ctx.params.id, s.seal("basic_enc", id, body.basic),
    s.seal("total_enc", id, body.total), body.effectiveFrom, body.source,
    s.seal("note_enc", id, body.note ?? null), ctx.user!.id, at]);
  await ownerAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "contract.salary-recorded", entityType: "contract-salary",
    entityId: id, data: { employeeId: ctx.params.id, source: body.source } });
  return toView(s, row!);
}

/**
 * The record effective on the period's last day for each employee
 * (latest effective date, then latest entry), decrypted in memory.
 */
export async function loadContracts(tx: Db, deps: HandlerDeps, c: string,
  p: Period, ids: string[]) {
  const { last } = periodBounds(p);
  const rows = await tx.query<Row>(`SELECT * FROM contract_salaries
    WHERE company_id = $1 AND employee_id = ANY ($2::uuid[])
      AND effective_from <= $3
    ORDER BY effective_from DESC, created_at DESC, id DESC`, [c, ids, last]);
  const s = await sealerFor(tx, deps, c, TABLE);
  const seen = new Map<string, { employeeId: string; basic: Fils;
    total: Fils }>();
  for (const r of rows) {
    if (!seen.has(r.employee_id)) {
      seen.set(r.employee_id, { employeeId: r.employee_id, ...amounts(s, r) });
    }
  }
  return [...seen.values()];
}
