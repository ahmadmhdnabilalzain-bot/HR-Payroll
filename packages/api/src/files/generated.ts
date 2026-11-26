import { createHash } from "node:crypto";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { ApiError } from "../http/errors";
import { safeFileName } from "./names";

/**
 * Plan 11: files this system made (report exports, inspection packs).
 * Not sniffed (the bytes are ours); stored like Plan 7 uploads, sealed
 * under the company data key at `<companyId>/files/<fileId>`, and
 * attached to their record at insert.
 */
export type GeneratedMime = "text/csv" | "application/pdf" |
  "application/zip";

export interface GeneratedFile {
  id: string;
  name: string;
  mime: GeneratedMime;
  size: number;
  sha256: string;
  uploadedAt: string;
}

const sha256 = (b: Uint8Array) =>
  createHash("sha256").update(b).digest("hex");

export async function storeGeneratedFile(tx: Db, deps: HandlerDeps,
  companyId: string, createdBy: string, name: string, mime: GeneratedMime,
  bytes: Uint8Array, attachTo: string,
  onFailure?: (undo: () => Promise<void>) => void): Promise<GeneratedFile> {
  const id = deps.newId();
  const key = `${companyId}/files/${id}`;
  const at = deps.now().toISOString();
  const file = { id, name: safeFileName(name), mime, size: bytes.length,
    sha256: sha256(bytes), uploadedAt: at };
  // Inserted unclaimed by the caller (Plan 7's insert policy), then
  // attached in the same transaction (write once).
  await tx.query(`INSERT INTO files (id, company_id, name, mime, size,
      sha256, blob_key, uploaded_by, uploaded_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
  [id, companyId, file.name, mime, file.size, file.sha256, key, createdBy,
    at]);
  await tx.query(`UPDATE files SET attached_to = $3
    WHERE company_id = $1 AND id = $2`, [companyId, id, attachTo]);
  const [c] = await tx.query<{ dek_wrapped: string }>(
    "SELECT dek_wrapped FROM companies WHERE id = $1", [companyId]);
  if (c === undefined) throw new ApiError("NOT_FOUND");
  const sealed = deps.keyring.companyKey(c.dek_wrapped, companyId)
    .encryptBytes(`${companyId}:files:blob:${id}`, bytes);
  onFailure?.(() => deps.blobs.delete(key));
  await deps.blobs.put(key, sealed);
  return file;
}
