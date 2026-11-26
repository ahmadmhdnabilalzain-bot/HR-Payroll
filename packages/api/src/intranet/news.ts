import type {
  Audience,
  NewsCreate,
  NewsPost,
  NewsUpdate,
} from "@payroll/contract";
import { emitEvent } from "../channels/events";
import { eventCtx } from "../channels/notify";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { audienceUsers } from "./audience-users";
import {
  canSee,
  checkBodies,
  intranetAudit,
  isEditor,
  mustSee,
} from "./access";

type IdCtx<B = unknown> = ReqCtx<B, unknown, { id: string }>;

interface PostRow {
  id: string;
  title: string;
  title_ar: string | null;
  body: string;
  body_ar: string | null;
  audience: Audience;
  pinned: boolean;
  status: NewsPost["status"];
  author_user_id: string;
  author_name: string;
  proposal_id: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

const SELECT = `SELECT p.*, coalesce(u.display_name, '') AS author_name
  FROM intranet_posts p LEFT JOIN users u ON u.id = p.author_user_id`;

function toPost(ctx: ReqCtx, r: PostRow): NewsPost {
  return { id: r.id, title: r.title, titleAr: r.title_ar, body: r.body,
    bodyAr: r.body_ar, audience: isEditor(ctx) ? r.audience : null,
    pinned: r.pinned, status: r.status,
    author: { userId: r.author_user_id, displayName: r.author_name },
    publishedAt: r.published_at, createdAt: r.created_at,
    updatedAt: r.updated_at, proposalId: r.proposal_id, arReviewed: false };
}

async function loadPost(ctx: ReqCtx, id: string, lock = false)
  : Promise<PostRow> {
  const [r] = await ctx.tx.query<PostRow>(
    `${SELECT} WHERE p.company_id = $1 AND p.id = $2
     ${lock ? "FOR UPDATE OF p" : ""}`, [ctx.tenant!.companyId, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

/** Pinned first, then newest published; drafts for editors only. */
export async function listNews(ctx: ReqCtx): Promise<{ items: NewsPost[] }> {
  const rows = await ctx.tx.query<PostRow>(
    `${SELECT} WHERE p.company_id = $1
     ORDER BY p.pinned DESC, p.published_at DESC NULLS LAST,
       p.created_at DESC, p.id`, [ctx.tenant!.companyId]);
  const out: NewsPost[] = [];
  for (const r of rows) {
    if (await canSee(ctx, r.status, r.audience)) out.push(toPost(ctx, r));
  }
  return { items: out };
}

/** A draft post (also the assistant's approved news proposal, Task 9). */
export async function createNewsDraft(ctx: ReqCtx, b: NewsCreate,
  proposalId: string | null = null): Promise<NewsPost> {
  checkBodies(b.body, b.bodyAr);
  const id = ctx.deps.newId();
  const at = ctx.deps.now().toISOString();
  await ctx.tx.query(
    `INSERT INTO intranet_posts (id, company_id, title, title_ar, body,
       body_ar, audience, pinned, status, author_user_id, proposal_id,
       created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8,
       'draft', $9, $10, $11, $11)`,
    [id, ctx.tenant!.companyId, b.title, b.titleAr ?? null, b.body,
      b.bodyAr ?? null, JSON.stringify(b.audience), b.pinned, ctx.user!.id,
      proposalId, at]);
  await intranetAudit(ctx, "intranet.news-created", "intranet-post", id,
    { postId: id });
  return toPost(ctx, await loadPost(ctx, id));
}

export const createNews = (ctx: ReqCtx<NewsCreate>) =>
  createNewsDraft(ctx, ctx.body);

const COLS: Record<keyof NewsUpdate, string> = { title: "title",
  titleAr: "title_ar", body: "body", bodyAr: "body_ar",
  audience: "audience", pinned: "pinned" };

export async function updateNews(ctx: IdCtx<NewsUpdate>): Promise<NewsPost> {
  const r = await loadPost(ctx, ctx.params.id, true);
  checkBodies(ctx.body.body, ctx.body.bodyAr);
  const keys = (Object.keys(ctx.body) as (keyof NewsUpdate)[])
    .filter((k) => ctx.body[k] !== undefined).sort();
  const vals = keys.map((k) => k === "audience"
    ? JSON.stringify(ctx.body.audience) : ctx.body[k]);
  const sets = keys.map((k, i) => `${COLS[k]} = $${i + 4}`);
  await ctx.tx.query(
    `UPDATE intranet_posts SET ${[...sets, "updated_at = $3"].join(", ")}
     WHERE company_id = $1 AND id = $2`,
    [ctx.tenant!.companyId, r.id, ctx.deps.now().toISOString(), ...vals]);
  await intranetAudit(ctx, "intranet.news-updated", "intranet-post", r.id,
    { postId: r.id, changed: keys });
  return toPost(ctx, await loadPost(ctx, r.id));
}

async function setStatus(ctx: IdCtx, from: string, to: string,
  action: string): Promise<PostRow> {
  const r = await loadPost(ctx, ctx.params.id, true);
  if (r.status !== from) throw new ApiError("POST_NOT_DRAFT");
  const at = ctx.deps.now().toISOString();
  await ctx.tx.query(
    `UPDATE intranet_posts SET status = $3, updated_at = $4,
       published_at = CASE WHEN $3 = 'published' THEN $4::timestamptz
         ELSE published_at END
     WHERE company_id = $1 AND id = $2`,
    [ctx.tenant!.companyId, r.id, to, at]);
  await intranetAudit(ctx, action, "intranet-post", r.id, { postId: r.id });
  return loadPost(ctx, r.id);
}

/** Draft to published; the audience hears of it (title only). */
export async function publishNews(ctx: IdCtx): Promise<NewsPost> {
  const r = await setStatus(ctx, "draft", "published",
    "intranet.news-published");
  await emitEvent(eventCtx(ctx), { type: "users.notify",
    kind: "intranet-news", vars: { title: r.title },
    userIds: await audienceUsers(ctx, r.audience),
    link: { routeId: "listNews", id: null } });
  return toPost(ctx, r);
}

export async function withdrawNews(ctx: IdCtx): Promise<NewsPost> {
  const r = await loadPost(ctx, ctx.params.id);
  if (r.status === "withdrawn") throw new ApiError("POST_NOT_DRAFT");
  return toPost(ctx, await setStatus(ctx, r.status, "withdrawn",
    "intranet.news-withdrawn"));
}

/** Kept for the GET of one post by later tasks. */
export async function visiblePost(ctx: ReqCtx, id: string)
  : Promise<NewsPost> {
  const r = await loadPost(ctx, id);
  await mustSee(ctx, r.status, r.audience);
  return toPost(ctx, r);
}
