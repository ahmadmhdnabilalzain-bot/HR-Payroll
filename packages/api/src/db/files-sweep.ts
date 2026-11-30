import type { Db } from "./db";
import type { BlobStore } from "../storage/blob";

export interface SweepDeps {
  /** Every company id (see `listCompanyIds`). */
  companies: () => Promise<string[]>;
  /** The table owner (deployed: `payroll_owner`), which may INSERT here. */
  owner: Db;
  blobs: BlobStore;
  now: () => Date;
  olderThanHours: number;
}

export interface SweepResult {
  /** Files marked and moved to the archive key. */
  archived: number;
  /** One entry per company whose sweep failed; the rest still ran. */
  failed: { companyId: string; error: string }[];
}

/**
 * Every table that points at a file by (company_id, file_id), and the
 * journals' list of source files. A file any of them names is never
 * swept, whether or not it was claimed. A test pins this list against
 * the foreign keys the schema has.
 */
export const FILE_REFERENCES: readonly { table: string; column: string }[] = [
  { table: "employee_document_versions", column: "file_id" },
  { table: "library_versions", column: "file_id" },
  { table: "letters", column: "file_id" },
  { table: "document_reads", column: "file_id" },
  { table: "bills", column: "file_id" },
];

const NOT_REFERENCED = FILE_REFERENCES.map((r) =>
  `AND NOT EXISTS (SELECT 1 FROM ${r.table} x WHERE ` +
  `x.company_id = f.company_id AND x.${r.column} = f.id)`).join("\n  ") +
  `\n  AND NOT EXISTS (SELECT 1 FROM journals j WHERE ` +
  "j.company_id = f.company_id AND f.id = ANY(j.file_ids))";

const archiveKey = (companyId: string, fileId: string) =>
  `${companyId}/archive/${fileId}`;

async function moveBlob(blobs: BlobStore, from: string, to: string) {
  const bytes = await blobs.get(from);
  if (bytes === null) return;
  if (await blobs.get(to) === null) await blobs.put(to, bytes);
  await blobs.delete(from);
}

async function sweepCompany(d: SweepDeps, id: string, cutoff: string)
  : Promise<number> {
  const moved = await d.owner.transaction(async (tx) => {
    await tx.query("SELECT set_config('app.company_id', $1, true)", [id]);
    return tx.query<{ file_id: string; blob_key: string }>(
      `WITH c AS (
         SELECT f.company_id, f.id, f.blob_key FROM files f
         WHERE f.company_id = $1 AND f.attached_to IS NULL
           AND f.uploaded_at < $2
           AND NOT EXISTS (SELECT 1 FROM files_quarantine q
             WHERE q.company_id = f.company_id AND q.file_id = f.id)
           ${NOT_REFERENCED}),
       ins AS (
         INSERT INTO files_quarantine (company_id, file_id, archive_key,
           reason)
         SELECT company_id, id, company_id::text || '/archive/' || id::text,
           'unclaimed' FROM c RETURNING file_id)
       SELECT c.id AS file_id, c.blob_key FROM c
       JOIN ins ON ins.file_id = c.id`, [id, cutoff]);
  });
  // The marker is committed first, so a marked file can no longer be
  // claimed; a blob that fails to move stays where it was.
  for (const m of moved) {
    await moveBlob(d.blobs, m.blob_key, archiveKey(id, m.file_id));
  }
  return moved.length;
}

/**
 * `main.ts sweep-files` (no scheduler): marks files nobody claimed
 * within `olderThanHours` as quarantined and moves their blobs to an
 * archive key, company by company. Nothing is deleted (LEDGER 24ak):
 * the file row stays, and the blob is kept under the archive prefix.
 * Each company runs on the owner connection with `app.company_id` set
 * to that company, so forced RLS confines it to one tenant; one
 * company's failure is reported and the run goes on.
 */
export async function sweepUnclaimedFiles(d: SweepDeps)
  : Promise<SweepResult> {
  const cutoff = new Date(d.now().getTime() - d.olderThanHours * 3600_000)
    .toISOString();
  const out: SweepResult = { archived: 0, failed: [] };
  for (const id of await d.companies()) {
    try {
      out.archived += await sweepCompany(d, id, cutoff);
    } catch (e) {
      out.failed.push({ companyId: id,
        error: e instanceof Error ? e.message : String(e) });
    }
  }
  return out;
}
