import type { Finding } from "@payroll/contract";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { sealerFor } from "../people/employees";

/**
 * The chain of stored files of one run (LEDGER 24ac). A file is
 * replaced, never changed: a replacement names the file it replaces, and
 * the current file is the one nothing replaces. The migration lets a run
 * have one root and each file be replaced once, so there is one current.
 */
export interface FileRow {
  id: string;
  pay_run_id: string;
  file_name: string;
  total: bigint;
  text_enc: string;
  findings_enc: string;
  error_count: number;
  warning_count: number;
  created_at: string;
  bank_drift: string[];
  supersedes: string | null;
  supersede_reason: "route-changed" | "account-corrected" |
    "pay-corrected" | null;
  supersedes_downloaded: boolean | null;
  corrections_applied: number;
  pay_corrections_applied: number;
  created_by: string;
}

/**
 * What stops a file: an error finding, and a failed IBAN check whatever
 * severity it was stored with (a file made before the check was an error
 * recorded it as a warning).
 */
export const blocking = (f: Finding): boolean =>
  f.severity === "error" || f.code === "IBAN_CHECKSUM";

/** The file of a run that nothing replaces, or null before the first. */
export async function currentFile(tx: Db, companyId: string, runId: string):
  Promise<FileRow | null> {
  const [r] = await tx.query<FileRow>(
    `SELECT s.* FROM sif_files s
     WHERE s.company_id = $1 AND s.pay_run_id = $2 AND NOT EXISTS (
       SELECT 1 FROM sif_files n
       WHERE n.company_id = s.company_id AND n.supersedes = s.id)`,
    [companyId, runId]);
  return r ?? null;
}

/** The file that replaced this one, if any. */
export async function replacementOf(tx: Db, companyId: string, id: string):
  Promise<string | null> {
  const [r] = await tx.query<{ id: string }>(
    "SELECT id FROM sif_files WHERE company_id = $1 AND supersedes = $2",
    [companyId, id]);
  return r?.id ?? null;
}

/** True when anyone downloaded this file (both file kinds). */
export async function wasDownloaded(tx: Db, companyId: string, id: string):
  Promise<boolean> {
  const rows = await tx.query(
    `SELECT 1 FROM audit_events WHERE company_id = $1 AND entity_id = $2
     AND action IN ('sif.downloaded', 'salary-file.downloaded') LIMIT 1`,
    [companyId, id]);
  return rows.length > 0;
}

export async function findingsOf(tx: Db, deps: HandlerDeps,
  companyId: string, r: FileRow): Promise<Finding[]> {
  const s = await sealerFor(tx, deps, companyId, "sif_files");
  return JSON.parse(s.open("findings_enc", r.id, r.findings_enc)!) as
    Finding[];
}

/** A stored file that may be given out: counted clean and none blocking. */
export async function isUsable(tx: Db, deps: HandlerDeps, companyId: string,
  r: FileRow): Promise<boolean> {
  return r.error_count === 0 &&
    !(await findingsOf(tx, deps, companyId, r)).some(blocking);
}
