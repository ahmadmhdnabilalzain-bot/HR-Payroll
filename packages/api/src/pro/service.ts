/**
 * HR's side of the PRO share portal (LEDGER 24ae item 7, 24df): raise
 * a case, issue and revoke links, read the case with its match, record
 * the payment, close. Owner and hr only (the route table says so). A
 * token is returned once, at creation; only its hash is stored.
 */
import type {
  ProCaseCreate,
  ProLinkCreate,
  ProPaymentRecord,
} from "@payroll/contract";
import { auditFor } from "../audit/hr-audit";
import { parseAed } from "../db/money";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { hashProToken, newProToken } from "./token";
import {
  caseView,
  linkView,
  matchOf,
  newest,
  submissionView,
} from "./view";
import * as store from "./store";

const DAY_MS = 86_400_000;
const DEFAULT_DAYS = 14;

const company = (ctx: ReqCtx) => ctx.tenant!.companyId;

async function caseOf(ctx: ReqCtx, id: string, lock = false) {
  const c = await store.getCase(ctx.tx, company(ctx), id, lock);
  if (c === undefined) throw new ApiError("NOT_FOUND");
  return c;
}

/** Issues a link for a case: the row (hash only) and the token. */
async function issue(ctx: ReqCtx, caseId: string, scope: "request" |
  "invoice", days: number | undefined) {
  const now = ctx.deps.now();
  const token = newProToken(ctx.deps.randomBytes);
  const row = await store.insertLink(ctx.tx, company(ctx), {
    id: ctx.deps.newId(), caseId, scope, tokenHash: hashProToken(token),
    by: ctx.user!.id, at: now.toISOString(),
    expiresAt: new Date(now.getTime() + (days ?? DEFAULT_DAYS) * DAY_MS)
      .toISOString() });
  await auditFor(ctx, "pro_link", "pro.link.created", row.id,
    { proCase: caseId, proLink: row.id, proScope: scope });
  return { link: linkView(row, now), token };
}

export async function createProCase(ctx: ReqCtx<ProCaseCreate>) {
  const b = ctx.body;
  const now = ctx.deps.now();
  const row = await store.insertCase(ctx.tx, company(ctx), {
    id: ctx.deps.newId(), paperKind: b.paperKind,
    requestType: b.requestType, holderName: b.holderName ?? null,
    request: b.request ?? "", neededBy: b.neededBy ?? null,
    raisedBy: ctx.user!.id, raisedAt: now.toISOString() });
  await auditFor(ctx, "pro_case", "pro.case.created", row.id,
    { proCase: row.id });
  const issued = await issue(ctx, row.id, "request", b.linkExpiresInDays);
  return { case: caseView(row), ...issued };
}

export async function listProCases(ctx: ReqCtx) {
  const rows = await store.listCases(ctx.tx, company(ctx));
  return { items: rows.map(caseView) };
}

type IdCtx<B = unknown> = ReqCtx<B, unknown, { id: string }>;

export async function getProCase(ctx: IdCtx) {
  const c = await caseOf(ctx, ctx.params.id);
  const now = ctx.deps.now();
  const links = await store.linksOf(ctx.tx, company(ctx), c.id);
  const subs = await store.submissionsOf(ctx.tx, company(ctx), c.id);
  return { case: caseView(c), links: links.map((l) => linkView(l, now)),
    submissions: subs.map(submissionView), match: matchOf(c, subs) };
}

export async function createProLink(ctx: IdCtx<ProLinkCreate>) {
  const c = await caseOf(ctx, ctx.params.id, true);
  if (c.state === "closed") throw new ApiError("PRO_CASE_CLOSED");
  if (ctx.body.scope === "invoice") {
    const subs = await store.submissionsOf(ctx.tx, company(ctx), c.id);
    if (newest(subs, "quotation") === undefined) {
      throw new ApiError("PRO_QUOTATION_REQUIRED");
    }
  }
  return issue(ctx, c.id, ctx.body.scope, ctx.body.expiresInDays);
}

export async function revokeProLink(ctx: IdCtx) {
  const now = ctx.deps.now();
  const l = await store.getLink(ctx.tx, company(ctx), ctx.params.id, true);
  if (l === undefined) throw new ApiError("NOT_FOUND");
  // Revoking twice is a no-op: one audit line, the first time.
  if (l.revoked_at === null) {
    await store.revokeLink(ctx.tx, company(ctx), l.id, ctx.user!.id,
      now.toISOString());
    await auditFor(ctx, "pro_link", "pro.link.revoked", l.id,
      { proCase: l.case_id, proLink: l.id, proScope:
        l.scope as "request" | "invoice" });
  }
  const after = await store.getLink(ctx.tx, company(ctx), l.id);
  return linkView(after!, now);
}

export async function recordProPayment(ctx: IdCtx<ProPaymentRecord>) {
  const c = await caseOf(ctx, ctx.params.id, true);
  if (c.state === "closed") throw new ApiError("PRO_CASE_CLOSED");
  const subs = await store.submissionsOf(ctx.tx, company(ctx), c.id);
  if (newest(subs, "quotation") === undefined) {
    throw new ApiError("PRO_QUOTATION_REQUIRED");
  }
  await store.setPayment(ctx.tx, company(ctx), c.id, {
    total: parseAed(ctx.body.total), paidOn: ctx.body.paidOn,
    method: ctx.body.method, by: ctx.user!.id });
  await auditFor(ctx, "pro_case", "pro.payment.recorded", c.id,
    { proCase: c.id, proMethod: ctx.body.method });
  return caseView((await caseOf(ctx, c.id)));
}

export async function closeProCase(ctx: IdCtx) {
  const c = await caseOf(ctx, ctx.params.id, true);
  if (c.state === "closed") throw new ApiError("PRO_CASE_CLOSED");
  const subs = await store.submissionsOf(ctx.tx, company(ctx), c.id);
  if (newest(subs, "invoice") === undefined || c.paid_total === null) {
    throw new ApiError("PRO_CASE_NOT_READY");
  }
  await store.closeCase(ctx.tx, company(ctx), c.id, ctx.user!.id,
    ctx.deps.now().toISOString());
  await auditFor(ctx, "pro_case", "pro.case.closed", c.id,
    { proCase: c.id });
  return caseView((await caseOf(ctx, c.id)));
}
