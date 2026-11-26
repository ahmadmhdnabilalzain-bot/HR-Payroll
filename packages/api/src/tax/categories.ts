import type {
  TaxCategory,
  TaxCategoryCreate,
  TaxCategoryUpdate,
} from "@payroll/contract";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { auditOf, vatAudit } from "./audit";

interface CategoryRow {
  id: string;
  code: string;
  name: string;
  name_ar: string | null;
  treatment: TaxCategory["treatment"];
  direction: TaxCategory["direction"];
  status: TaxCategory["status"];
  in_use: boolean;
}

/** `inUse` once any VAT document names the category (Task 7). */
const SELECT = `SELECT c.*, EXISTS (SELECT 1 FROM vat_documents d
    WHERE d.company_id = c.company_id AND d.category_id = c.id) AS in_use
  FROM tax_categories c`;

const toCategory = (r: CategoryRow): TaxCategory => ({ id: r.id,
  code: r.code, name: r.name, nameAr: r.name_ar, treatment: r.treatment,
  direction: r.direction, status: r.status, inUse: r.in_use });

export async function listTaxCategories(tx: Db, companyId: string)
  : Promise<TaxCategory[]> {
  const rows = await tx.query<CategoryRow>(
    `${SELECT} WHERE c.company_id = $1 ORDER BY c.code`, [companyId]);
  return rows.map(toCategory);
}

export async function loadTaxCategory(tx: Db, companyId: string,
  id: string): Promise<TaxCategory> {
  const [r] = await tx.query<CategoryRow>(
    `${SELECT} WHERE c.company_id = $1 AND c.id = $2`, [companyId, id]);
  if (r === undefined) throw new ApiError("TAX_CATEGORY_NOT_FOUND");
  return toCategory(r);
}

/** A taken code is 409 (ON CONFLICT, so a race is never a 500). */
export async function createTaxCategory(ctx: ReqCtx<TaxCategoryCreate>)
  : Promise<TaxCategory> {
  const c = ctx.tenant!.companyId;
  const b = ctx.body;
  const id = ctx.deps.newId();
  const done = await ctx.tx.query(
    `INSERT INTO tax_categories (id, company_id, code, name, name_ar,
       treatment, direction, status, created_by, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'active', $8, $9)
     ON CONFLICT (company_id, code) DO NOTHING RETURNING id`,
    [id, c, b.code, b.name, b.nameAr, b.treatment, b.direction,
      ctx.user!.id, ctx.deps.now().toISOString()]);
  if (done.length === 0) throw new ApiError("TAX_CATEGORY_CODE_TAKEN");
  await vatAudit(ctx.tx, auditOf(ctx, "vat.category.created",
    "tax-category", id, {}));
  return loadTaxCategory(ctx.tx, c, id);
}

export async function updateTaxCategory(ctx: ReqCtx<TaxCategoryUpdate,
  unknown, { id: string }>): Promise<TaxCategory> {
  const c = ctx.tenant!.companyId;
  const r = await loadTaxCategory(ctx.tx, c, ctx.params.id);
  const b = ctx.body;
  await ctx.tx.query(
    `UPDATE tax_categories SET name = $3, name_ar = $4, status = $5
     WHERE company_id = $1 AND id = $2`,
    [c, r.id, b.name ?? r.name,
      b.nameAr === undefined ? r.nameAr : b.nameAr, b.status ?? r.status]);
  await vatAudit(ctx.tx, auditOf(ctx, "vat.category.updated",
    "tax-category", r.id, { changed: Object.keys(b).sort() }));
  return loadTaxCategory(ctx.tx, c, r.id);
}
