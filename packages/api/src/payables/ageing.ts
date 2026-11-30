import { AGEING_BUCKETS, type AgeingBucketKey } from "@payroll/contract";
import type { Db } from "../db/db";
import { signedWire } from "../ledger/month-end-read";

export interface AgeingCell {
  bucket: AgeingBucketKey;
  amount: string;
  bills: number;
}

export interface AgeingRow {
  supplierId: string;
  supplierName: string;
  buckets: AgeingCell[];
  total: string;
}

export interface Ageing {
  rows: AgeingRow[];
  totals: AgeingCell[];
  total: string;
}

interface Sql {
  supplier_id: string;
  name: string;
  bucket: AgeingBucketKey;
  amount: string;
  bills: number;
}

export const AGEING_BASIS = "Booked bills in AED, by days past the due " +
  "date. Each amount is the sum of the stored gross totals (a credit " +
  "note counts as minus). A payment proposal moves no money, so it does " +
  "not reduce what is owed.";

const empty = (): Map<AgeingBucketKey, { f: bigint; n: number }> =>
  new Map(AGEING_BUCKETS.map((b) => [b, { f: 0n, n: 0 }]));

const cells = (m: Map<AgeingBucketKey, { f: bigint; n: number }>)
  : AgeingCell[] => AGEING_BUCKETS.map((b) => ({ bucket: b,
  amount: signedWire(m.get(b)!.f), bills: m.get(b)!.n }));

/**
 * The payables ageing as of a date. The buckets are cut in the query
 * and the stored `gross_total` is summed there; nothing is recomputed
 * from the lines. Booked bills only, in AED (a bill in another
 * currency cannot be submitted yet). A bill booked after `asOf` is
 * left out; one reversed since still shows as it stood only if it is
 * booked now, which is the stored state this report reads.
 */
export async function payablesAgeing(tx: Db, companyId: string,
  entityId: string, asOf: string): Promise<Ageing> {
  const rows = await tx.query<Sql>(
    `SELECT b.supplier_id, s.name,
       CASE WHEN b.due_date IS NULL THEN 'no-due-date'
         WHEN $3::date - b.due_date <= 0 THEN 'not-due'
         WHEN $3::date - b.due_date <= 30 THEN '1-30'
         WHEN $3::date - b.due_date <= 60 THEN '31-60'
         WHEN $3::date - b.due_date <= 90 THEN '61-90'
         ELSE 'over-90' END AS bucket,
       SUM(CASE WHEN b.kind = 'credit-note' THEN -b.gross_total
         ELSE b.gross_total END)::text AS amount,
       COUNT(*)::int AS bills
     FROM bills b JOIN suppliers s
       ON s.company_id = b.company_id AND s.id = b.supplier_id
     WHERE b.company_id = $1 AND b.entity_id = $2 AND b.status = 'booked'
       AND b.currency = 'AED'
       AND (b.booked_at AT TIME ZONE 'UTC')::date <= $3::date
     GROUP BY b.supplier_id, s.name, 3
     ORDER BY s.name, b.supplier_id`, [companyId, entityId, asOf]);
  const by = new Map<string, { name: string;
    m: Map<AgeingBucketKey, { f: bigint; n: number }> }>();
  const all = empty();
  for (const r of rows) {
    const e = by.get(r.supplier_id) ?? { name: r.name, m: empty() };
    by.set(r.supplier_id, e);
    const f = BigInt(r.amount);
    for (const m of [e.m, all]) {
      const c = m.get(r.bucket)!;
      c.f += f;
      c.n += r.bills;
    }
  }
  const sum = (m: Map<AgeingBucketKey, { f: bigint; n: number }>) =>
    [...m.values()].reduce((a, c) => a + c.f, 0n);
  return { rows: [...by.entries()].map(([id, e]) => ({ supplierId: id,
    supplierName: e.name, buckets: cells(e.m),
    total: signedWire(sum(e.m)) })), totals: cells(all),
  total: signedWire(sum(all)) };
}
