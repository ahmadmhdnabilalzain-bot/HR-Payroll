import type {
  Audience,
  IntranetPage,
  PageCreate,
  PageUpdate,
} from "@payroll/contract";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { canSee, checkBodies, intranetAudit, isEditor, mustSee } from
  "./access";

type SlugCtx<B = unknown> = ReqCtx<B, unknown, { slug: string }>;

export interface PageRow {
  id: string;
  slug: string;
  current_version: number;
  audience: Audience;
  is_policy: boolean;
  status: IntranetPage["status"];
  title: string;
  title_ar: string | null;
  body: string;
  body_ar: string | null;
  updated_by: string;
  updated_at: string;
}

const SELECT = `SELECT p.id, p.slug, p.current_version, p.audience,
    p.is_policy, p.status, v.title, v.title_ar, v.body, v.body_ar,
    v.updated_by, v.updated_at
  FROM intranet_pages p JOIN intranet_page_versions v
    ON v.company_id = p.company_id AND v.page_id = p.id
    AND v.version = p.current_version`;

export function toPage(ctx: ReqCtx, r: PageRow): IntranetPage {
  return { id: r.id, slug: r.slug, title: r.title, titleAr: r.title_ar,
    body: r.body, bodyAr: r.body_ar,
    audience: isEditor(ctx) ? r.audience : null, isPolicy: r.is_policy,
    status: r.status, version: r.current_version, updatedBy: r.updated_by,
    updatedAt: r.updated_at };
}

/** Every page of the company at its current version (internal). */
export async function allPages(ctx: ReqCtx): Promise<PageRow[]> {
  return ctx.tx.query<PageRow>(`${SELECT} WHERE p.company_id = $1
    ORDER BY p.slug`, [ctx.tenant!.companyId]);
}

async function bySlug(ctx: ReqCtx, slug: string, lock = false)
  : Promise<PageRow> {
  const [r] = await ctx.tx.query<PageRow>(`${SELECT}
    WHERE p.company_id = $1 AND p.slug = $2 ${lock ? "FOR UPDATE OF p"
      : ""}`, [ctx.tenant!.companyId, slug]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

export async function listPages(ctx: ReqCtx)
  : Promise<{ items: IntranetPage[] }> {
  const out: IntranetPage[] = [];
  for (const r of await allPages(ctx)) {
    if (await canSee(ctx, r.status, r.audience)) out.push(toPage(ctx, r));
  }
  return { items: out };
}

export async function getPage(ctx: SlugCtx): Promise<IntranetPage> {
  const r = await bySlug(ctx, ctx.params.slug);
  await mustSee(ctx, r.status, r.audience);
  return toPage(ctx, r);
}

async function writeVersion(ctx: ReqCtx, pageId: string, version: number,
  v: { title: string; titleAr: string | null; body: string;
    bodyAr: string | null }): Promise<void> {
  await ctx.tx.query(
    `INSERT INTO intranet_page_versions (company_id, page_id, version,
       title, title_ar, body, body_ar, updated_by, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [ctx.tenant!.companyId, pageId, version, v.title, v.titleAr, v.body,
      v.bodyAr, ctx.user!.id, ctx.deps.now().toISOString()]);
  await intranetAudit(ctx, "intranet.page-saved", "intranet-page", pageId,
    { pageId, pageVersion: version });
}

export async function createPage(ctx: ReqCtx<PageCreate>)
  : Promise<IntranetPage> {
  const b = ctx.body;
  checkBodies(b.body, b.bodyAr);
  const taken = await ctx.tx.query(
    "SELECT 1 FROM intranet_pages WHERE company_id = $1 AND slug = $2",
    [ctx.tenant!.companyId, b.slug]);
  if (taken.length > 0) throw new ApiError("PAGE_SLUG_TAKEN");
  const id = ctx.deps.newId();
  await ctx.tx.query(
    `INSERT INTO intranet_pages (id, company_id, slug, current_version,
       audience, is_policy, status) VALUES ($1, $2, $3, 1, $4, $5, $6)`,
    [id, ctx.tenant!.companyId, b.slug, JSON.stringify(b.audience),
      b.isPolicy, b.status]);
  await writeVersion(ctx, id, 1, { title: b.title,
    titleAr: b.titleAr ?? null, body: b.body, bodyAr: b.bodyAr ?? null });
  return toPage(ctx, await bySlug(ctx, b.slug));
}

/** Each update is a new version; audience and flags change in place. */
export async function updatePage(ctx: SlugCtx<PageUpdate>)
  : Promise<IntranetPage> {
  const r = await bySlug(ctx, ctx.params.slug, true);
  const b = ctx.body;
  checkBodies(b.body, b.bodyAr);
  const next = r.current_version + 1;
  await writeVersion(ctx, r.id, next, { title: b.title ?? r.title,
    titleAr: b.titleAr ?? r.title_ar, body: b.body ?? r.body,
    bodyAr: b.bodyAr ?? r.body_ar });
  await ctx.tx.query(
    `UPDATE intranet_pages SET current_version = $3, audience = $4,
       is_policy = $5, status = $6 WHERE company_id = $1 AND id = $2`,
    [ctx.tenant!.companyId, r.id, next,
      JSON.stringify(b.audience ?? r.audience), b.isPolicy ?? r.is_policy,
      b.status ?? r.status]);
  return toPage(ctx, await bySlug(ctx, r.slug));
}

export async function listPageVersions(ctx: SlugCtx) {
  const r = await bySlug(ctx, ctx.params.slug);
  const rows = await ctx.tx.query<{ version: number; updated_by: string;
    updated_at: string }>(
    `SELECT version, updated_by, updated_at FROM intranet_page_versions
     WHERE company_id = $1 AND page_id = $2 ORDER BY version`,
    [ctx.tenant!.companyId, r.id]);
  return { items: rows.map((v) => ({ version: v.version,
    updatedBy: v.updated_by, updatedAt: v.updated_at })) };
}
