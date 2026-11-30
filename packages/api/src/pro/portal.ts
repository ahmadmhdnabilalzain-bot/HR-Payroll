/**
 * The PRO's side (LEDGER 24ae item 7, 24df): three public routes, no
 * session. The token in the path is the credential. Order of checks:
 *   1. the caller's address is rate limited (shared throttle store);
 *   2. the token's SHA-256 is looked up (definer function): unknown is
 *      PRO_LINK_INVALID and counts as a failure for that address;
 *   3. the link has its own per-minute limit (rate_counters), counted
 *      in a transaction of its own so a refused call still counts;
 *   4. in the company's own transaction: revoked, then expired, then
 *      the step itself, then the audit line.
 * The answers carry the case's own fields and the PRO's own entries:
 * no pay, no payment, no match flags, no other person's data.
 */
import type {
  ProInvoiceSubmit,
  ProPortalCase,
  ProQuotationSubmit,
} from "@payroll/contract";
import { consumeRate } from "../channels/rate";
import type { Db } from "../db/db";
import { parseAed } from "../db/money";
import type { ReqCtx } from "../http/context";
import { appendAudit } from "../audit/audit";
import { gateIp, ipFailed } from "../http/auth-throttle";
import { ApiError } from "../http/errors";
import { invoiceFlags, invoiceKey } from "./match";
import { hashProToken } from "./token";
import { linkStatus, newest, submissionView } from "./view";
import * as store from "./store";

/** Per link and minute; a product default, not a provider limit. */
export const LINK_PER_MINUTE = 30;

type PortalCtx<B = unknown> = ReqCtx<B, unknown, { token: string }>;

interface Access { company: string; linkId: string }

async function access(ctx: PortalCtx): Promise<Access> {
  const deps = ctx.deps;
  await gateIp(ctx.enter, deps, ctx.clientIp, "pro-link");
  const hit = await ctx.enter({ companyId: null, userId: null },
    (tx) => store.lookupLink(tx, hashProToken(ctx.params.token)));
  if (hit === undefined) {
    await ipFailed(ctx.enter, deps, ctx.clientIp);
    throw new ApiError("PRO_LINK_INVALID");
  }
  const now = deps.now();
  const rate = await ctx.enter({ companyId: hit.company_id, userId: null },
    (tx) => consumeRate(tx, hit.company_id, "pro-link", hit.link_id,
      LINK_PER_MINUTE, 60, now));
  if (!rate.allowed) {
    const e = new ApiError("RATE_LIMITED");
    e.retryAfterSeconds = Math.max(1,
      Math.ceil((rate.resetAt.getTime() - now.getTime()) / 1000));
    throw e;
  }
  return { company: hit.company_id, linkId: hit.link_id };
}

/** The live link and its case, or the refusal for a dead link. */
async function liveLink(tx: Db, ctx: PortalCtx, a: Access) {
  const link = await store.getLink(tx, a.company, a.linkId, true);
  if (link === undefined) throw new ApiError("PRO_LINK_INVALID");
  const status = linkStatus(link, ctx.deps.now());
  if (status === "revoked") throw new ApiError("PRO_LINK_REVOKED");
  if (status === "expired") throw new ApiError("PRO_LINK_EXPIRED");
  const c = await store.getCase(tx, a.company, link.case_id, true);
  if (c === undefined) throw new ApiError("PRO_LINK_INVALID");
  return { link, c };
}

const audit = (tx: Db, ctx: PortalCtx, a: Access, caseId: string,
  action: string, data: Record<string, unknown>) =>
  appendAudit(tx, { companyId: a.company,
    at: ctx.deps.now().toISOString(), actorUserId: null, action,
    entityType: "pro_link", entityId: a.linkId,
    data: { proCase: caseId, proLink: a.linkId, ...data } });

const canSubmit = (scope: string, state: string)
  : "quotation" | "invoice" | null => {
  if (scope === "request" && (state === "requested" ||
    state === "quoted")) return "quotation";
  if (scope === "invoice" && (state === "quoted" ||
    state === "invoiced")) return "invoice";
  return null;
};

const entry = (s: ReturnType<typeof submissionView> | undefined) =>
  s === undefined ? null : { total: s.total, days: s.days,
    reference: s.reference, note: s.note, submittedAt: s.submittedAt };

export async function getProPortal(ctx: PortalCtx): Promise<ProPortalCase> {
  const a = await access(ctx);
  return ctx.enter({ companyId: a.company, userId: null }, async (tx) => {
    const { link, c } = await liveLink(tx, ctx, a);
    // The first open of a link is audited; later opens are counted on
    // the link (opened, last opened) and shown to HR.
    const first = await store.markOpened(tx, a.company, link.id,
      ctx.deps.now().toISOString());
    if (first) {
      await audit(tx, ctx, a, c.id, "pro.link.opened",
        { proScope: link.scope });
    }
    const subs = (await store.submissionsOf(tx, a.company, c.id))
      .map(submissionView);
    return { ref: c.ref, paperKind: c.paper_kind as ProPortalCase[
      "paperKind"], requestType: c.request_type,
    holderName: c.holder_name, request: c.request, neededBy: c.needed_by,
    state: c.state as ProPortalCase["state"],
    scope: link.scope as "request" | "invoice",
    linkExpiresAt: link.expires_at,
    canSubmit: canSubmit(link.scope, c.state),
    quotation: entry(subs.filter((s) => s.kind === "quotation").at(-1)),
    invoice: entry(subs.filter((s) => s.kind === "invoice").at(-1)) };
  });
}

export async function submitProQuotation(
  ctx: PortalCtx<ProQuotationSubmit>) {
  const a = await access(ctx);
  return ctx.enter({ companyId: a.company, userId: null }, async (tx) => {
    const { link, c } = await liveLink(tx, ctx, a);
    if (c.state === "closed") throw new ApiError("PRO_CASE_CLOSED");
    if (canSubmit(link.scope, c.state) !== "quotation") {
      throw new ApiError("PRO_LINK_SCOPE");
    }
    const at = ctx.deps.now().toISOString();
    await store.insertSubmission(tx, a.company, { id: ctx.deps.newId(),
      caseId: c.id, linkId: link.id, kind: "quotation",
      total: parseAed(ctx.body.total), days: ctx.body.days,
      reference: null, note: ctx.body.note ?? "", flags: [], at });
    await store.setState(tx, a.company, c.id, "quoted");
    await audit(tx, ctx, a, c.id, "pro.quotation.submitted",
      { proScope: link.scope });
    return { ref: c.ref, kind: "quotation" as const, receivedAt: at };
  });
}

export async function submitProInvoice(ctx: PortalCtx<ProInvoiceSubmit>) {
  const a = await access(ctx);
  return ctx.enter({ companyId: a.company, userId: null }, async (tx) => {
    const { link, c } = await liveLink(tx, ctx, a);
    if (c.state === "closed") throw new ApiError("PRO_CASE_CLOSED");
    if (canSubmit(link.scope, c.state) !== "invoice") {
      throw new ApiError("PRO_LINK_SCOPE");
    }
    const subs = await store.submissionsOf(tx, a.company, c.id);
    const q = newest(subs, "quotation");
    if (q === undefined) throw new ApiError("PRO_QUOTATION_REQUIRED");
    const total = parseAed(ctx.body.total);
    const flags = invoiceFlags({ invoiceTotal: total,
      quotationTotal: BigInt(q.total),
      paidTotal: c.paid_total === null ? null : BigInt(c.paid_total),
      duplicate: newest(subs, "invoice") !== undefined ||
        await store.invoiceNumberTaken(tx, a.company,
          invoiceKey(ctx.body.number)) });
    const at = ctx.deps.now().toISOString();
    await store.insertSubmission(tx, a.company, { id: ctx.deps.newId(),
      caseId: c.id, linkId: link.id, kind: "invoice", total, days: null,
      reference: ctx.body.number, note: ctx.body.note ?? "", flags, at });
    await store.setState(tx, a.company, c.id, "invoiced");
    await audit(tx, ctx, a, c.id, "pro.invoice.submitted",
      { proScope: link.scope, proFlags: flags });
    // The PRO is told it was received, never what HR's match found.
    return { ref: c.ref, kind: "invoice" as const, receivedAt: at };
  });
}
