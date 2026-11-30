import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";
const LATER = "2026-03-15T08:00:00.000Z";

const rowId = (companyId: string, slot: string) =>
  `${slot}${companyId.slice(2)}`;

/** One row in each PRO share portal table (migration 2140). */
export async function seedProRows(admin: Db, c: string, user: string)
  : Promise<void> {
  const kase = rowId(c, "6a");
  const link = rowId(c, "6b");
  await admin.query(
    `INSERT INTO pro_cases (company_id, id, seq, ref, paper_kind,
       request_type, request, state, raised_by, raised_at)
     VALUES ($1, $2, 1, 'PRO-0001', 'labour-card', 'Renew a labour card',
       '', 'quoted', $3, $4)`, [c, kase, user, AT]);
  // A hash made of the company id: unique, and not any real token's.
  await admin.query(
    `INSERT INTO pro_share_links (company_id, id, case_id, scope,
       token_hash, created_by, created_at, expires_at)
     VALUES ($1, $2, $3, 'request', md5($7::text) || md5($7::text || 'x'),
       $4, $5, $6)`, [c, link, kase, user, AT, LATER, c]);
  await admin.query(
    `INSERT INTO pro_submissions (company_id, id, case_id, link_id, kind,
       total, days, submitted_at)
     VALUES ($1, $2, $3, $4, 'quotation', 125000, 10, $5)`,
    [c, rowId(c, "6c"), kase, link, AT]);
}
