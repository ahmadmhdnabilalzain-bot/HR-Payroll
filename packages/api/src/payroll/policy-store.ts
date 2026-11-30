import type {
  PayrollPolicy,
  PayrollPolicyInput,
} from "@payroll/contract";
import { fils } from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import type { Db } from "../db/db";
import { toMoney } from "../db/money";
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
  no_account_policy: FrozenPolicy["noAccountPolicy"];
  cutoff_day: number | null; one_off_cap_fils: bigint | null;
  unjustified_deduction_days: number;
  accounts_policy: FrozenPolicy["accountsPolicy"];
  set_by: string; set_at: string }

const LATEST = `SELECT version, overtime_min_minutes,
  overtime_round_minutes, overtime_rounding, no_account_policy,
  cutoff_day, one_off_cap_fils, unjustified_deduction_days,
  accounts_policy, set_by, set_at
  FROM payroll_policy_versions WHERE company_id = $1
  ORDER BY version DESC LIMIT 1`;

const frozen = (r: Row): FrozenPolicy => ({ version: r.version,
  overtimeMinMinutes: r.overtime_min_minutes,
  overtimeRoundMinutes: r.overtime_round_minutes,
  overtimeRounding: r.overtime_rounding,
  noAccountPolicy: r.no_account_policy, cutoffDay: r.cutoff_day,
  oneOffCap: r.one_off_cap_fils === null ? null
    : toMoney(fils(BigInt(r.one_off_cap_fils))),
  unjustifiedDeductionDays: r.unjustified_deduction_days,
  accountsPolicy: r.accounts_policy });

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

const FIELDS = ["overtimeMinMinutes", "overtimeRoundMinutes",
  "overtimeRounding", "noAccountPolicy", "cutoffDay", "oneOffCap",
  "unjustifiedDeductionDays", "accountsPolicy"] as const;

/** A write that leaves a setting out keeps the earlier value. */
export async function putPayrollPolicy(ctx: ReqCtx<PayrollPolicyInput>)
  : Promise<PayrollPolicy> {
  const { tx, body } = ctx;
  const c = ctx.tenant!.companyId;
  const before = await loadPolicy(tx, c);
  const next = { ...before, ...Object.fromEntries(Object.entries(body)
    .filter(([, v]) => v !== undefined)) } as FrozenPolicy;
  const version = before.version + 1;
  const at = ctx.deps.now().toISOString();
  await tx.query(
    `INSERT INTO payroll_policy_versions (company_id, version,
       overtime_min_minutes, overtime_round_minutes, overtime_rounding,
       no_account_policy, cutoff_day, one_off_cap_fils,
       unjustified_deduction_days, accounts_policy, set_by, set_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [c, version, next.overtimeMinMinutes, next.overtimeRoundMinutes,
      next.overtimeRounding, next.noAccountPolicy, next.cutoffDay,
      next.oneOffCap === null ? null : next.oneOffCap.replace(".", ""),
      next.unjustifiedDeductionDays, next.accountsPolicy, ctx.user!.id,
      at]);
  const changed = FIELDS.filter((k) => before[k] !== next[k]);
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "payroll-policy.updated", entityType: "payroll-policy",
    entityId: c, data: { version, changed } });
  return view(tx, c);
}
