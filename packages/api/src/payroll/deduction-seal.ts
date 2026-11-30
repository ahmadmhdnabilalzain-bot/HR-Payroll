import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { sealerFor, type Sealer } from "../people/employees";

/**
 * Deduction and loan amounts sealed at rest (LEDGER 24av), in
 * `pay_deductions.amount_enc` / `instalment_enc`, under the company
 * key with the row id in the AAD (migration 2104). A row written
 * before sealing still has its clear columns until `sealLegacy`
 * moves it; reads accept both so nothing breaks in between.
 */
export interface AmountRow {
  id: string;
  amount_fils: bigint | string | null;
  instalment_fils: bigint | string | null;
  amount_enc: string | null;
  instalment_enc: string | null;
}

export interface Amounts { amount: bigint; instalment: bigint | null }
export type OpenAmounts = (r: AmountRow) => Amounts;

const bi = (v: bigint | string): bigint => BigInt(v);

export function opener(s: Sealer): OpenAmounts {
  return (r) => {
    const amount = r.amount_enc !== null
      ? BigInt(s.open("amount_enc", r.id, r.amount_enc)!)
      : bi(r.amount_fils!);
    const instalment = r.instalment_enc !== null
      ? BigInt(s.open("instalment_enc", r.id, r.instalment_enc)!)
      : r.instalment_fils === null ? null : bi(r.instalment_fils);
    return { amount, instalment };
  };
}

export async function amountOpener(tx: Db, deps: HandlerDeps,
  companyId: string): Promise<OpenAmounts> {
  return opener(await sealerFor(tx, deps, companyId, "pay_deductions"));
}

export function sealAmounts(s: Sealer, id: string, amount: bigint,
  instalment: bigint | null): { amount_enc: string;
    instalment_enc: string | null } {
  return { amount_enc: s.seal("amount_enc", id, amount.toString())!,
    instalment_enc: instalment === null ? null
      : s.seal("instalment_enc", id, instalment.toString()) };
}

/**
 * Seals every row that still holds a clear amount, and clears the
 * clear columns in the same update. Safe to run again. Returns how
 * many rows moved.
 */
export async function sealLegacy(tx: Db, deps: HandlerDeps,
  companyId: string): Promise<number> {
  const rows = await tx.query<AmountRow>(
    `SELECT id, amount_fils, instalment_fils, amount_enc, instalment_enc
     FROM pay_deductions WHERE company_id = $1
       AND amount_enc IS NULL ORDER BY id`, [companyId]);
  if (rows.length === 0) return 0;
  const s = await sealerFor(tx, deps, companyId, "pay_deductions");
  for (const r of rows) {
    const e = sealAmounts(s, r.id, bi(r.amount_fils!),
      r.instalment_fils === null ? null : bi(r.instalment_fils));
    await tx.query(
      `UPDATE pay_deductions SET amount_enc = $3, instalment_enc = $4,
         amount_fils = NULL, instalment_fils = NULL
       WHERE company_id = $1 AND id = $2 AND amount_enc IS NULL`,
      [companyId, r.id, e.amount_enc, e.instalment_enc]);
  }
  return rows.length;
}
