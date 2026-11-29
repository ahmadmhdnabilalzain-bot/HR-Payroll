import type {
  PayrollPolicy,
  PayrollPolicyInput,
} from "@payroll/contract";
import { appendAudit } from "../audit/audit";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { DEFAULT_POLICY, type FrozenPolicy } from "./policy";

/**
 * The company's payroll policy: versioned, insert-only, audited (the
 * changed field names and the new version, never more). Reading it for
 * a run is `loadPolicy`; the run freezes what it read.
 */
interface Row { version: number; overtime_min_minutes: number;
  overtime_round_minutes: number;
  overtime_rounding: PayrollPolicyInput["overtimeRounding"];
  set_by: string; set_at: string }

const LATEST = `SELECT version, overtime_min_minutes,
  overtime_round_minutes, overtime_rounding, set_by, set_at
  FROM payroll_policy_versions WHERE company_id = $1
  ORDER BY version DESC LIMIT 1`;

const frozen = (r: Row): FrozenPolicy => ({ version: r.version,
  overtimeMinMinutes: r.overtime_min_minutes,
  overtimeRoundMinutes: r.overtime_round_minutes,
  overtimeRounding: r.overtime_rounding });

export async function loadPolicy(tx: Db, companyId: string)
  : Promise<FrozenPolicy> {
  const [r] = await tx.query<Row>(LATEST, [companyId]);
  return r === undefined ? DEFAULT_POLICY : frozen(r);
}

async function view(tx: Db, companyId: string): Promise<PayrollPolicy> {
  const [r] = await tx.query<Row>(LATEST, [companyId]);
  return r === undefined ? { ...DEFAULT_POLICY, setBy: null, setAt: null }
    : { ...frozen(r), setBy: r.set_by, setAt: r.set_at };
}

export const getPayrollPolicy = (ctx: ReqCtx): Promise<PayrollPolicy> =>
  view(ctx.tx, ctx.tenant!.companyId);

export async function putPayrollPolicy(ctx: ReqCtx<PayrollPolicyInput>)
  : Promise<PayrollPolicy> {
  const { tx, body } = ctx;
  const c = ctx.tenant!.companyId;
  const before = await loadPolicy(tx, c);
  const version = before.version + 1;
  const at = ctx.deps.now().toISOString();
  await tx.query(
    `INSERT INTO payroll_policy_versions (company_id, version,
       overtime_min_minutes, overtime_round_minutes, overtime_rounding,
       set_by, set_at) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [c, version, body.overtimeMinMinutes, body.overtimeRoundMinutes,
      body.overtimeRounding, ctx.user!.id, at]);
  const changed = (["overtimeMinMinutes", "overtimeRoundMinutes",
    "overtimeRounding"] as const).filter((k) => before[k] !== body[k]);
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "payroll-policy.updated", entityType: "payroll-policy",
    entityId: c, data: { version, changed } });
  return view(tx, c);
}
