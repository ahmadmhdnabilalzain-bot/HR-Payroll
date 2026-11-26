import type {
  EvidenceAdd,
  EvidenceCategory,
  EvidenceItem,
} from "@payroll/contract";
import { ownerAudit } from "../audit/owner-audit";
import type { Db } from "../db/db";
import { claimFile, readFile } from "../files/files";
import { BinaryReply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";

/**
 * The evidence locker (Ruling 20): items are added and superseded,
 * never changed or deleted (the database refuses both).
 */
export interface EvidenceRow {
  id: string; category: EvidenceCategory; label: string;
  year: number | null; month: number | null; employee_id: string | null;
  file_id: string; superseded_by: string | null; added_by: string;
  added_at: string; f_name: string; f_mime: string; f_size: number;
  f_sha256: string; f_at: string;
}

export const EVIDENCE_SELECT = `SELECT e.*, f.name AS f_name,
    f.mime AS f_mime, f.size AS f_size, f.sha256 AS f_sha256,
    f.uploaded_at AS f_at
  FROM evidence_items e JOIN files f ON f.company_id = e.company_id
    AND f.id = e.file_id`;

export const toItem = (r: EvidenceRow): EvidenceItem => ({ id: r.id,
  category: r.category, label: r.label,
  period: r.year === null ? null : { year: r.year, month: r.month! },
  employeeId: r.employee_id, file: { id: r.file_id, name: r.f_name,
    mime: r.f_mime, size: r.f_size, sha256: r.f_sha256, uploadedAt: r.f_at },
  supersededBy: r.superseded_by, addedBy: r.added_by, addedAt: r.added_at });

export async function loadEvidence(tx: Db, c: string, id: string,
  lock = false): Promise<EvidenceRow> {
  const [r] = await tx.query<EvidenceRow>(`${EVIDENCE_SELECT}
    WHERE e.company_id = $1 AND e.id = $2 ${lock ? "FOR UPDATE OF e" : ""}`,
  [c, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

type Query = { category?: EvidenceCategory; employeeId?: string;
  includeSuperseded?: "true" };

export async function listEvidence(ctx: ReqCtx<unknown, Query>)
  : Promise<{ items: EvidenceItem[] }> {
  const q = ctx.query;
  const rows = await ctx.tx.query<EvidenceRow>(`${EVIDENCE_SELECT}
    WHERE e.company_id = $1 AND ($2::text IS NULL OR e.category = $2)
      AND ($3::uuid IS NULL OR e.employee_id = $3)
      AND ($4 OR e.superseded_by IS NULL)
    ORDER BY e.added_at DESC, e.id`, [ctx.tenant!.companyId,
    q.category ?? null, q.employeeId ?? null,
    q.includeSuperseded === "true"]);
  return { items: rows.map(toItem) };
}

/** Inserts an item for a stored file (also used by the pack). */
export async function insertItem(tx: Db, c: string, i: { id: string;
  category: EvidenceCategory; label: string; period?: { year: number;
    month: number } | undefined; employeeId?: string | undefined;
  fileId: string; by: string; at: string }): Promise<void> {
  await tx.query(`INSERT INTO evidence_items (id, company_id, category,
      label, year, month, employee_id, file_id, added_by, added_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`, [i.id, c, i.category,
    i.label, i.period?.year ?? null, i.period?.month ?? null,
    i.employeeId ?? null, i.fileId, i.by, i.at]);
}

async function supersede(ctx: ReqCtx, oldId: string, newId: string,
  category: EvidenceCategory): Promise<void> {
  const c = ctx.tenant!.companyId;
  const old = await loadEvidence(ctx.tx, c, oldId, true);
  if (old.superseded_by !== null) {
    throw new ApiError("EVIDENCE_ALREADY_SUPERSEDED");
  }
  if (old.category !== category) {
    throw new ApiError("EVIDENCE_CATEGORY_MISMATCH");
  }
  await ctx.tx.query(`UPDATE evidence_items SET superseded_by = $3
    WHERE company_id = $1 AND id = $2`, [c, old.id, newId]);
  await ownerAudit(ctx.tx, { companyId: c, at: ctx.deps.now().toISOString(),
    actorUserId: ctx.user!.id, action: "evidence.superseded",
    entityType: "evidence", entityId: old.id, data: { category } });
}

export async function addEvidence(ctx: ReqCtx<EvidenceAdd>)
  : Promise<EvidenceItem> {
  const c = ctx.tenant!.companyId;
  const id = ctx.deps.newId();
  const at = ctx.deps.now().toISOString();
  const b = ctx.body;
  if (b.employeeId !== undefined) {
    const e = await ctx.tx.query("SELECT 1 FROM employees WHERE " +
      "company_id = $1 AND id = $2", [c, b.employeeId]);
    if (e.length === 0) throw new ApiError("NOT_FOUND");
  }
  await claimFile(ctx, b.fileId, `evidence:${id}`);
  await insertItem(ctx.tx, c, { id, category: b.category, label: b.label,
    period: b.period, employeeId: b.employeeId, fileId: b.fileId,
    by: ctx.user!.id, at });
  if (b.supersedes !== undefined) {
    await supersede(ctx, b.supersedes, id, b.category);
  }
  await ownerAudit(ctx.tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "evidence.added", entityType: "evidence", entityId: id,
    data: { category: b.category } });
  return toItem(await loadEvidence(ctx.tx, c, id));
}

/** GET /v1/evidence/{id}/download (MFA): the stored bytes. */
export async function downloadEvidence(ctx: ReqCtx<unknown, unknown,
  { id: string }>): Promise<BinaryReply> {
  const c = ctx.tenant!.companyId;
  const r = await loadEvidence(ctx.tx, c, ctx.params.id);
  const attached = r.category === "inspection-pack"
    ? `inspection-pack:${await packIdOf(ctx.tx, c, r.id)}` : `evidence:${r.id}`;
  const f = await readFile(ctx, r.file_id, attached);
  await ownerAudit(ctx.tx, { companyId: c, at: ctx.deps.now().toISOString(),
    actorUserId: ctx.user!.id, action: "evidence.downloaded",
    entityType: "evidence", entityId: r.id, data: { evidenceId: r.id } });
  return new BinaryReply(f.bytes, r.f_mime, r.f_name);
}

async function packIdOf(tx: Db, c: string, evidenceId: string) {
  const [p] = await tx.query<{ id: string }>(`SELECT id FROM
    inspection_packs WHERE company_id = $1 AND evidence_id = $2`,
  [c, evidenceId]);
  if (p === undefined) throw new ApiError("NOT_FOUND");
  return p.id;
}
