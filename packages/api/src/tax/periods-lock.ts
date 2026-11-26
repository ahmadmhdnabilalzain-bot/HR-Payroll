import type { Db } from "../db/db";
import { ApiError } from "../http/errors";

/**
 * Filed-period lock (Review Focus 3). Callers hold the company's tax
 * profile row FOR UPDATE, as marking a return filed does, so a write
 * and a filing never interleave.
 */
export async function periodFiledOn(tx: Db, companyId: string,
  taxDate: string): Promise<string | null> {
  const [r] = await tx.query<{ period_start: string }>(
    `SELECT period_start FROM vat_returns WHERE company_id = $1
     AND status = 'marked-filed' AND $2::date BETWEEN period_start
     AND period_end`, [companyId, taxDate]);
  return r?.period_start ?? null;
}

/** 409 PERIOD_FILED when a marked-filed return covers the date. */
export async function assertPeriodOpen(tx: Db, companyId: string,
  taxDate: string): Promise<void> {
  const filed = await periodFiledOn(tx, companyId, taxDate);
  if (filed !== null) {
    throw new ApiError("PERIOD_FILED", undefined, { periodStart: filed });
  }
}

/**
 * A correction points at a period marked filed that starts before the
 * correcting document's tax date; else 422 with the problem.
 */
export async function assertCorrectsFiled(tx: Db, companyId: string,
  periodStart: string, taxDate: string): Promise<void> {
  const [r] = await tx.query(
    `SELECT 1 FROM vat_returns WHERE company_id = $1 AND period_start = $2
     AND status = 'marked-filed'`, [companyId, periodStart]);
  const problems = [...(r === undefined ? ["CORRECTS_OPEN_PERIOD"] : []),
    ...(periodStart >= taxDate ? ["CORRECTS_LATER_PERIOD"] : [])];
  if (problems.length > 0) {
    throw new ApiError("VAT_DOCUMENT_INVALID", undefined, { problems });
  }
}
