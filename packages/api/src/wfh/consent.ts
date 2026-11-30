import type { WfhConsent } from "@payroll/contract";
import type { Db } from "../db/db";
import { ApiError } from "../http/errors";
import { getWfhSettings } from "./settings";

/**
 * Records a decision of the caller's own employee (the body has no
 * employee id). A grant or decline must name the current notice (409
 * NOTICE_VERSION_STALE); a withdrawal applies to the current one.
 */
export async function recordConsent(tx: Db, companyId: string,
  employeeId: string, version: number | null,
  decision: WfhConsent["decision"], ids: { id: string; at: string })
  : Promise<WfhConsent> {
  const s = await getWfhSettings(tx, companyId);
  if (s.noticeVersion === null) throw new ApiError("NOTICE_REQUIRED");
  if (version !== null && version !== s.noticeVersion) {
    throw new ApiError("NOTICE_VERSION_STALE");
  }
  await tx.query(
    `INSERT INTO wfh_consents (id, company_id, employee_id,
       notice_version, decision, at) VALUES ($1, $2, $3, $4, $5, $6)`,
    [ids.id, companyId, employeeId, s.noticeVersion, decision, ids.at]);
  return { employeeId, noticeVersion: s.noticeVersion, decision,
    at: ids.at };
}

/**
 * Erasure at withdrawal (PDPL Art 15): the employee's pauses and every
 * tracking sample leave use. They move to the archive and are never
 * deleted (LEDGER 24ak). Returns the number of sample rows.
 */
export async function eraseOnWithdraw(tx: Db, _companyId: string,
  employeeId: string): Promise<number> {
  // Open pauses too: they are tracking data as well (review N6).
  const [r] = await tx.query<{ activity: number; locations: number }>(
    "SELECT * FROM archive_wfh_data($1, NULL, 'withdrawal')", [employeeId]);
  return (r?.activity ?? 0) + (r?.locations ?? 0);
}
