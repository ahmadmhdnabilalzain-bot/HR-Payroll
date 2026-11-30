import {
  jetConfigFrom,
  runJetTests,
  type JetCompany,
  type JetEntry,
  type JetFinding,
} from "@payroll/engine/jet";
import type { ParamValue } from "@payroll/engine";
import { CodedError } from "../../coded-error";
import { isoTimestamp } from "../../db/db";
import type { ReportScope } from "./scope";

/**
 * A read-only journal-entry check over one entity's ledger, up to the
 * head the report scope was opened at. It selects journals for a
 * person to look at and changes nothing: no write, no audit entry.
 */
interface Row {
  id: string;
  number: string;
  entry_date: string;
  posting_date: string;
  created_at: string;
  origin: string;
  created_by: string;
  prepared_by: string | null;
  memo: string | null;
  total_debit: string;
}

/** Journals typed in by a person; the rest come from business events. */
const MANUAL_ORIGIN = "manual";

export const toJetEntry = (r: Row): JetEntry => ({ journalId: r.id,
  number: String(r.number), entryDate: r.entry_date,
  postingDate: r.posting_date, createdAt: isoTimestamp(r.created_at),
  memo: r.memo, total: BigInt(r.total_debit),
  manual: r.origin === MANUAL_ORIGIN, createdBy: r.created_by,
  preparedBy: r.prepared_by });

export interface JetQuery {
  from: string;
  to: string;
  company: JetCompany;
  /** Must name the company's `weekendPattern`; other figures optional. */
  settings: Record<string, ParamValue>;
}

/** The findings for journals dated in the window. */
export async function journalTestFindings(s: ReportScope, q: JetQuery)
  : Promise<JetFinding[]> {
  if (!s.canSeePay) {
    throw new CodedError("JET_NEEDS_PAY_VIEW",
      "Journal tests need the view-pay-cost grant");
  }
  const rows = await s.tx.query<Row>(
    `SELECT id, number::text AS number, entry_date::text AS entry_date,
       posting_date::text AS posting_date, created_at::text AS created_at,
       origin, created_by, prepared_by, memo, total_debit::text AS total_debit
     FROM journals
     WHERE company_id = $1 AND entity_id = $2 AND chain_seq <= $3
       AND entry_date >= $4 AND entry_date <= $5
     ORDER BY chain_seq`,
    [s.p.companyId, s.p.entityId, s.head.seq, q.from, q.to]);
  const config = jetConfigFrom(s.today, q.settings, q.company);
  return runJetTests(rows.map(toJetEntry), config);
}
