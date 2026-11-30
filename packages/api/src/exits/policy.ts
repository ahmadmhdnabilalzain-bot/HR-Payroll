import {
  EXIT_POLICY_DEFAULT,
  ExitNoticeOverrideUpdate,
  ExitPolicyUpdate,
  type ExitPolicyApplied,
  type ExitPolicyView,
} from "@payroll/contract";
import { auditFor } from "../audit/hr-audit";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { loadEmployee } from "../people/employees";

/**
 * The company's exit settings (LEDGER 24ck, 24cl): the setting `policy`
 * and the person-by-person `noticeOverrides` of the module `exits` in
 * the tenant module settings. No row means the defaults the screens
 * show today (40 days, a 30 day wage month, the allowance taken), so an
 * unset company gives the same figures as before.
 */
const MODULE = "exits";

interface Stored {
  policy: { noticeDays: number; dailyDivisor: number;
    deductOwed: boolean };
  overrides: Record<string, number>;
  at: string | null;
}

interface Row { settings: { policy?: Partial<Stored["policy"]>;
  noticeOverrides?: Record<string, number> }; updated_at: string }

/** A stored value this code does not accept is a loud error. */
function checked(r: Row): Stored {
  const p = { ...EXIT_POLICY_DEFAULT, ...(r.settings.policy ?? {}) };
  const ok = ExitPolicyUpdate.safeParse(p);
  if (!ok.success) throw new Error("stored exit policy is not valid");
  const o = r.settings.noticeOverrides ?? {};
  for (const [id, days] of Object.entries(o)) {
    const v = ExitNoticeOverrideUpdate.safeParse({ days });
    if (!v.success || id.length === 0) {
      throw new Error("stored notice override is not valid");
    }
  }
  return { policy: p, overrides: o,
    at: new Date(r.updated_at).toISOString() };
}

export async function readPolicy(tx: Db, companyId: string, lock = false):
  Promise<Stored> {
  const [r] = await tx.query<Row>(
    `SELECT settings, updated_at FROM tenant_module_settings
     WHERE company_id = $1 AND module_id = $2${lock ? " FOR UPDATE" : ""}`,
    [companyId, MODULE]);
  if (r === undefined) {
    return { policy: { ...EXIT_POLICY_DEFAULT }, overrides: {}, at: null };
  }
  return checked(r);
}

function viewOf(s: Stored): ExitPolicyView {
  return { ...s.policy, configured: s.at !== null, setAt: s.at,
    noticeOverrides: Object.entries(s.overrides).sort()
      .map(([employeeId, days]) => ({ employeeId, days })) };
}

/** What applied to one person: their own notice, else the default. */
export function appliedFor(s: Stored, employeeId: string)
  : ExitPolicyApplied {
  const own = s.overrides[employeeId];
  return { noticeDays: own ?? s.policy.noticeDays,
    noticeFromOverride: own !== undefined,
    dailyDivisor: s.policy.dailyDivisor,
    deductOwed: s.policy.deductOwed };
}

export const getExitPolicy = async (ctx: ReqCtx): Promise<ExitPolicyView> =>
  viewOf(await readPolicy(ctx.tx, ctx.tenant!.companyId));

/** Makes the row (empty) so the next read can lock it. */
async function ensureRow(ctx: ReqCtx, at: string): Promise<void> {
  await ctx.tx.query(
    `INSERT INTO tenant_module_settings (company_id, module_id,
       schema_version, settings, updated_at)
     VALUES ($1, $2, 1, '{}'::jsonb, $3) ON CONFLICT DO NOTHING`,
    [ctx.tenant!.companyId, MODULE, at]);
}

async function save(ctx: ReqCtx, s: Stored, at: string): Promise<void> {
  await ctx.tx.query(
    `UPDATE tenant_module_settings SET settings = $3::jsonb,
       updated_at = $4 WHERE company_id = $1 AND module_id = $2`,
    [ctx.tenant!.companyId, MODULE, JSON.stringify(
      { policy: s.policy, noticeOverrides: s.overrides }), at]);
}

/** Locks the row, reads it as stored (defaults when it was just made). */
async function locked(ctx: ReqCtx, at: string): Promise<Stored> {
  await ensureRow(ctx, at);
  const [r] = await ctx.tx.query<Row>(
    `SELECT settings, updated_at FROM tenant_module_settings
     WHERE company_id = $1 AND module_id = $2 FOR UPDATE`,
    [ctx.tenant!.companyId, MODULE]);
  return checked(r!);
}

export async function putExitPolicy(ctx: ReqCtx<ExitPolicyUpdate>)
  : Promise<ExitPolicyView> {
  const at = ctx.deps.now().toISOString();
  const cur = await locked(ctx, at);
  const b = ctx.body;
  const next = { ...cur, policy: { noticeDays: b.noticeDays ??
    cur.policy.noticeDays, dailyDivisor: b.dailyDivisor ??
    cur.policy.dailyDivisor, deductOwed: b.deductOwed ??
    cur.policy.deductOwed } };
  await save(ctx, next, at);
  await auditFor(ctx, "exit-policy", "exit.policy-set",
    ctx.tenant!.companyId, {
      changed: Object.keys(b).filter((k) =>
        b[k as keyof ExitPolicyUpdate] !== undefined).sort(),
      exitNoticeDays: next.policy.noticeDays,
      exitDivisor: next.policy.dailyDivisor,
      exitDeductOwed: next.policy.deductOwed });
  return viewOf(await readPolicy(ctx.tx, ctx.tenant!.companyId));
}

/** A person's own notice, or `null` to go back to the default. */
export async function putNoticeOverride(ctx: ReqCtx<
  ExitNoticeOverrideUpdate, unknown, { id: string }>)
  : Promise<ExitPolicyView> {
  const co = ctx.tenant!.companyId;
  const e = await loadEmployee(ctx.tx, ctx.deps, co, ctx.params.id);
  const at = ctx.deps.now().toISOString();
  const cur = await locked(ctx, at);
  const rest = Object.fromEntries(Object.entries(cur.overrides)
    .filter(([id]) => id !== e.id));
  const days = ctx.body.days;
  await save(ctx, { ...cur, overrides: days === null ? rest
    : { ...rest, [e.id]: days } }, at);
  await auditFor(ctx, "exit-policy", "exit.notice-set", e.id,
    days === null ? { employeeId: e.id, exitNoticeCleared: true }
      : { employeeId: e.id, exitNoticeDays: days });
  return viewOf(await readPolicy(ctx.tx, co));
}
