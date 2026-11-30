import {
  DEFAULT_PAY_RUN_CHAIN,
  type ChainStep,
  type PayRunApprovalChain,
  type PayRunChain,
} from "@payroll/contract";
import type { Db } from "../db/db";

/**
 * Reads and writes of the pay run's chain tables (LEDGER 24bg): the
 * company's current chain, a run's copy of it, and its signatures.
 */
export interface VersionRow { version: number; steps: ChainStep[];
  set_by: string; set_at: string }

export const LATEST = `SELECT version, steps, set_by, set_at
  FROM pay_run_chain_versions WHERE company_id = $1
  ORDER BY version DESC LIMIT 1`;

export const GROUP_LATEST = `SELECT version, steps, set_by, set_at
  FROM pay_group_chain_versions WHERE company_id = $1 AND pay_group = $2
  ORDER BY version DESC LIMIT 1`;

export async function chainView(tx: Db, companyId: string)
  : Promise<PayRunChain> {
  const [r] = await tx.query<VersionRow>(LATEST, [companyId]);
  return r === undefined ? { configured: false, version: 0,
    steps: [...DEFAULT_PAY_RUN_CHAIN], setBy: null, setAt: null }
    : { configured: true, version: r.version, steps: r.steps,
      setBy: r.set_by, setAt: r.set_at };
}

/**
 * Copies the company's current chain onto a new draft run and records
 * the preparer as step 1. Returns the chain version, or null when the
 * company has no chain (the run keeps the two-step behaviour).
 */
export async function startChain(tx: Db, companyId: string, runId: string,
  creatorId: string, at: string, payGroup: string | null = null)
  : Promise<number | null> {
  // A group's own chain first, else the company chain (the null group).
  const own = payGroup === null ? undefined
    : (await tx.query<VersionRow>(GROUP_LATEST, [companyId, payGroup]))[0];
  const [r] = own !== undefined ? [own]
    : await tx.query<VersionRow>(LATEST, [companyId]);
  if (r === undefined) return null;
  await tx.query(
    `UPDATE pay_runs SET chain = $3::jsonb, chain_version = $4,
       pay_group = $5 WHERE company_id = $1 AND id = $2`,
    [companyId, runId, JSON.stringify(r.steps), r.version,
      own === undefined ? null : payGroup]);
  await tx.query(
    `INSERT INTO pay_run_signoffs (company_id, pay_run_id, step,
       signed_by, signed_at) VALUES ($1, $2, 1, $3, $4)`,
    [companyId, runId, creatorId, at]);
  return r.version;
}

interface SignRow { pay_run_id: string; step: number; signed_by: string;
  signed_at: string }

interface ChainHolder { id: string; chain: ChainStep[] | null;
  chain_version: number | null }

/** Maps each run with its chain progress (none for a run without). */
export async function withApprovalChain<R extends ChainHolder, T>(tx: Db,
  rows: R[], f: (r: R, chain?: PayRunApprovalChain) => T): Promise<T[]> {
  const ids = rows.filter((r) => r.chain !== null).map((r) => r.id);
  const signed = ids.length === 0 ? [] : await tx.query<SignRow>(
    `SELECT pay_run_id, step, signed_by, signed_at FROM pay_run_signoffs
     WHERE pay_run_id = ANY($1::uuid[]) ORDER BY pay_run_id, step`, [ids]);
  return rows.map((r) => {
    if (r.chain === null) return f(r);
    const mine = signed.filter((s) => s.pay_run_id === r.id);
    const steps = r.chain.map((s, i) => {
      const hit = mine.find((m) => m.step === i + 1);
      return { position: i + 1, who: s.who, mfaStepUp: s.mfaStepUp,
        signedBy: hit?.signed_by ?? null, signedAt: hit?.signed_at ?? null };
    });
    const next = steps.find((s) => s.signedBy === null)?.position ?? null;
    return f(r, { version: r.chain_version!, steps, next });
  });
}

