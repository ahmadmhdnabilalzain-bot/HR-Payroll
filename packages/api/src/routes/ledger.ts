import {
  LEDGER_PAGE_MAX,
  type JournalDraftCreate,
  type JournalRead,
  type RepostCreate,
  type RuleProposalCreate,
} from "@payroll/contract";
import { parseLedgerMoney } from "@payroll/engine";
import { openRequest } from "../approvals/requests";
import type { SubjectHandlers } from "../approvals/subjects";
import type { Db } from "../db/db";
import type { AppDeps } from "../deps";
import { register, type App, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { anchorHead } from "../ledger/anchor";
import { guarded } from "../ledger/api-errors";
import { recordIntegrityCheck, verifyEntityChain }
  from "../ledger/integrity";
import { loadDraft, postDraft, prepareDraft } from "../ledger/manual";
import type { ManualContent } from "../ledger/entry";
import { companyKeyOf } from "../ledger/outbox";
import { requestRepost } from "../ledger/repost";
import { requestPeriodClose } from "../ledger/period-close";
import { runPosting } from "../ledger/posting-run";
import { ensurePostingWorker } from "../ledger/posting-worker";
import {
  assertAuditReader,
  assertGrant,
  type Principal,
} from "../ledger/principal";
import { assertReader, principalFor } from "../ledger/route-access";
import { registerLedgerExpenseRoutes } from "./ledger-expense";
import { registerLedgerReportRoutes } from "./ledger-reports";
import {
  listRuleVersions,
  proposeRule,
  signOffRule,
} from "../ledger/rules-store";

type Q = { entityId: string };
const co = (ctx: ReqCtx) => ctx.tenant!.companyId;
const stamp = (ctx: ReqCtx) => ({ at: ctx.deps.now().toISOString(),
  newId: ctx.deps.newId });

function contentOf(b: JournalDraftCreate["content"]): ManualContent {
  if (b.kind === "reversal") {
    return { kind: "reversal", entityId: b.entityId,
      journalId: b.journalId, memo: b.memo ?? null };
  }
  return { kind: "entry", journal: { entityId: b.entityId,
    series: b.series, entryDate: b.entryDate, sourceType: b.sourceType,
    sourceId: b.sourceId, memo: b.memo ?? null,
    lines: b.lines.map((l) => ({ accountCode: l.accountCode,
      debit: parseLedgerMoney(l.debit), credit: parseLedgerMoney(l.credit),
      departmentId: l.departmentId ?? null,
      taxCode: l.taxCode ?? null })) } };
}

interface JRow {
  id: string;
  entity_id: string;
  series: string;
  number: bigint;
  posting_date: string;
  original_period: string | null;
  origin: "system" | "manual";
  rule_id: string | null;
  rule_version: number | null;
  reverses_id: string | null;
  total_debit: bigint;
  line_count: number;
  hash: string;
  seq: string;
}

interface LRow {
  journal_id: string;
  line_no: number;
  account_code: string;
  account_class: string;
  debit: bigint;
  credit: bigint;
  department_id: string | null;
}

const money = (f: bigint) => `${f < 0n ? "-" : ""}${(f < 0n ? -f : f) /
  100n}.${String((f < 0n ? -f : f) % 100n).padStart(2, "0")}`;

/**
 * Journals with their lines. A journal with a line on a pay-confidential
 * account shows its amounts only to a holder of view-pay-cost; to
 * anyone else it is `masked` and its totals and amounts are null.
 */
async function readJournals(tx: Db, p: Principal, where: string,
  args: unknown[], limit = 1): Promise<JournalPage> {
  const fetched = await tx.query<JRow>(
    `SELECT id, entity_id, series, number, posting_date, original_period,
       origin, rule_id, rule_version, reverses_id, total_debit,
       line_count, hash, chain_seq::text AS seq FROM journals
     WHERE company_id = $1 AND entity_id = $2 ${where}
     ORDER BY chain_seq DESC LIMIT $${args.length + 3}`,
    [p.companyId, p.entityId, ...args, limit + 1]);
  // One row more than asked says there is more; it is never returned.
  const js = fetched.slice(0, limit);
  const ls = js.length === 0 ? [] : await tx.query<LRow>(
    `SELECT journal_id, line_no, account_code, account_class, debit,
       credit, department_id FROM journal_lines
     WHERE company_id = $1 AND journal_id = ANY($2::uuid[])
     ORDER BY journal_id, line_no`,
    [p.companyId, `{${js.map((j) => j.id).join(",")}}`]);
  const seePay = p.grants.has("view-pay-cost");
  const items = js.map((j) => {
    const own = ls.filter((l) => l.journal_id === j.id);
    const masked = !seePay && own.some((l) =>
      l.account_class === "pay-confidential");
    return { id: j.id, entityId: j.entity_id, series: j.series,
      number: Number(j.number), postingDate: j.posting_date,
      originalPeriod: j.original_period, origin: j.origin,
      ruleId: j.rule_id, ruleVersion: j.rule_version,
      reversesId: j.reverses_id, masked,
      totalDebit: masked ? null : money(j.total_debit),
      lineCount: j.line_count, hash: j.hash,
      // A masked journal hides every amount: debits equal credits, so
      // the visible lines would give away the hidden ones.
      lines: own.map((l) => ({ lineNo: l.line_no,
        accountCode: l.account_code, accountClass: l.account_class,
        debit: masked ? null : money(l.debit),
        credit: masked ? null : money(l.credit),
        departmentId: l.department_id })) };
  });
  const more = fetched.length > limit;
  return { items, truncated: more,
    next: more ? js[js.length - 1]!.seq : null };
}

interface JournalPage {
  items: JournalRead[];
  truncated: boolean;
  next: string | null;
}

/** One page of journals, newest first, from the `after` cursor. */
function journalPage(tx: Db, p: Principal, q: { period?: string;
  after?: string; limit?: number }): Promise<JournalPage> {
  const where: string[] = [];
  const args: unknown[] = [];
  if (q.period !== undefined) {
    args.push(Number(q.period.slice(0, 4)), Number(q.period.slice(5, 7)));
    where.push("AND period_year = $3 AND period_month = $4");
  }
  if (q.after !== undefined) {
    args.push(q.after);
    where.push(`AND chain_seq < $${args.length + 2}::bigint`);
  }
  return readJournals(tx, p, where.join(" "), args,
    q.limit ?? LEDGER_PAGE_MAX);
}

interface ExRow {
  id: string;
  event_id: string;
  code: string;
  detail: string;
  status: string;
  created_at: string;
  cur: string;
}

/**
 * One page of posting exceptions, newest first (time, then id, both
 * descending). The cursor carries the time to the microsecond as the
 * database wrote it, so no row is skipped or repeated at a page edge.
 */
async function exceptionPage(tx: Db, p: Principal, q: { after?: string;
  limit?: number }) {
  const limit = q.limit ?? LEDGER_PAGE_MAX;
  const args: unknown[] = [p.companyId, p.entityId];
  let after = "";
  if (q.after !== undefined) {
    const [at, id] = q.after.split("|");
    args.push(at, id);
    after = "AND (created_at, id) < ($3::timestamptz, $4::uuid)";
  }
  args.push(limit + 1);
  const fetched = await tx.query<ExRow>(
    `SELECT id, event_id, code, detail, status, created_at,
       to_char(created_at AT TIME ZONE 'UTC',
         'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS cur
     FROM posting_exceptions WHERE company_id = $1 AND entity_id = $2
       ${after}
     ORDER BY created_at DESC, id DESC LIMIT $${args.length}`, args);
  const rows = fetched.slice(0, limit);
  const last = rows[rows.length - 1];
  const more = fetched.length > limit;
  return { items: rows.map((r) => ({ id: r.id, eventId: r.event_id,
    code: r.code, detail: r.detail, status: r.status,
    createdAt: r.created_at })), truncated: more,
  next: more && last !== undefined ? `${last.cur}|${last.id}` : null };
}

export function registerLedgerRoutes(app: App, deps: AppDeps,
  handlers: SubjectHandlers): void {
  registerLedgerReportRoutes(app, deps);
  registerLedgerExpenseRoutes(app, deps);
  register(app, deps, "listJournals", (ctx: ReqCtx<unknown, Q & {
    period?: string; after?: string; limit?: number }>) =>
    guarded(async () => {
      const p = await principalFor(ctx, ctx.query.entityId);
      assertReader(p);
      return journalPage(ctx.tx, p, ctx.query);
    }));
  register(app, deps, "getJournal", (ctx: ReqCtx<unknown, Q,
    { id: string }>) => guarded(async () => {
    const p = await principalFor(ctx, ctx.query.entityId);
    assertReader(p);
    const [j] = (await readJournals(ctx.tx, p, "AND id = $3",
      [ctx.params.id])).items;
    if (j === undefined) throw new ApiError("NOT_FOUND");
    return j;
  }));
  register(app, deps, "createJournalDraft", (ctx: ReqCtx<
    JournalDraftCreate>) => guarded(async () => {
    const p = await principalFor(ctx, ctx.body.content.entityId);
    const id = await prepareDraft(ctx.tx, p, stamp(ctx),
      contentOf(ctx.body.content));
    const a = await openRequest(ctx, handlers, "journal", id,
      ctx.user!.id);
    return { id, entityId: p.entityId, status: "prepared",
      approvalId: a.id, journalId: null };
  }));
  register(app, deps, "postJournalDraft", (ctx: ReqCtx<unknown, unknown,
    { id: string }>) => guarded(async () => {
    const d = await loadDraft(ctx.tx, co(ctx), ctx.params.id);
    const p = await principalFor(ctx, d.entity_id);
    assertGrant(p, "post");
    const key = await companyKeyOf(ctx.tx, ctx.deps, co(ctx));
    const j = await postDraft(ctx.tx, p, stamp(ctx), d.id, key);
    return { id: j.id, series: j.series, number: Number(j.number),
      postingDate: j.postingDate, hash: j.hash };
  }));
  register(app, deps, "listPeriods", (ctx: ReqCtx<unknown, Q>) =>
    guarded(async () => {
      const p = await principalFor(ctx, ctx.query.entityId);
      assertReader(p);
      const rows = await ctx.tx.query<{ year: number; month: number;
        status: string }>(
        `SELECT year, month, status FROM ledger_periods
         WHERE company_id = $1 AND entity_id = $2
         ORDER BY year, month`, [p.companyId, p.entityId]);
      return { items: rows.map((r) => ({ status: r.status, period:
        `${r.year}-${String(r.month).padStart(2, "0")}` })) };
    }));
  type CloseBody = { entityId: string; period: string;
    target: "soft-closed" | "closed" };
  register(app, deps, "requestPeriodClose", (ctx: ReqCtx<CloseBody>) =>
    guarded(async () => {
    const p = await principalFor(ctx, ctx.body.entityId);
    const id = await requestPeriodClose(ctx.tx, p, stamp(ctx),
      ctx.body.period, ctx.body.target,
      await companyKeyOf(ctx.tx, ctx.deps, p.companyId));
    const a = await openRequest(ctx, handlers, "period-close", id,
      ctx.user!.id);
    return { id, period: ctx.body.period, target: ctx.body.target,
      status: "requested", approvalId: a.id };
    }));
  register(app, deps, "getLedgerIntegrity", (ctx: ReqCtx<unknown, Q>) =>
    guarded(async () => {
      const p = await principalFor(ctx, ctx.query.entityId);
      assertAuditReader(p);
      const r = await verifyEntityChain(ctx.tx, p.companyId, p.entityId);
      // Who ran the check and when goes to the audit chain (counts only).
      await recordIntegrityCheck(ctx.tx, p.companyId, p.userId,
        stamp(ctx).at, r);
      const [d] = await ctx.tx.query<{ n: string }>(
        `SELECT count(*)::text AS n FROM journals
         WHERE company_id = $1 AND entity_id = $2
           AND abs(extract(epoch FROM recorded_at - created_at)) > 300`,
        [p.companyId, p.entityId]);
      return { ...r, clockDriftCount: Number(d!.n) };
    }));
  register(app, deps, "anchorLedgerHead", (ctx: ReqCtx<unknown, Q>) =>
    guarded(async () => anchorHead(ctx.tx, await principalFor(ctx,
      ctx.query.entityId), stamp(ctx))));
  register(app, deps, "runPosting", (ctx: ReqCtx<unknown, Q>) =>
    guarded(async () => {
      const p = await principalFor(ctx, ctx.query.entityId);
      if (!p.isOwner) assertGrant(p, "post");
      return runPosting(ctx.tx, await companyKeyOf(ctx.tx, ctx.deps,
        co(ctx)), stamp(ctx), p.companyId, p.entityId, p.userId);
    }));
  register(app, deps, "repostPostingSource", (ctx: ReqCtx<
    RepostCreate>) => guarded(async () => requestRepost(ctx.tx,
    await companyKeyOf(ctx.tx, ctx.deps, co(ctx)), await principalFor(ctx,
      ctx.body.entityId), stamp(ctx), ctx.body.sourceType,
    ctx.body.sourceId)));
  register(app, deps, "listPostingExceptions", (ctx: ReqCtx<unknown, Q & {
    after?: string; limit?: number }>) => guarded(async () => {
    const p = await principalFor(ctx, ctx.query.entityId);
    assertReader(p);
    return exceptionPage(ctx.tx, p, ctx.query);
  }));
  register(app, deps, "pinPostingWorker", (ctx: ReqCtx<unknown, Q>) =>
    guarded(async () => ({ userId: await ensurePostingWorker(ctx.tx,
      await principalFor(ctx, ctx.query.entityId), stamp(ctx)) })));
  register(app, deps, "listPostingRules", (ctx: ReqCtx<unknown, Q>) =>
    guarded(async () => {
      const p = await principalFor(ctx, ctx.query.entityId);
      assertReader(p);
      const rows = await listRuleVersions(ctx.tx, p.companyId, p.entityId);
      return { items: rows.map((r) => ({ ruleId: r.rule_id,
        version: r.version, event: r.event, series: r.definition.series,
        effectiveFrom: r.effective_from, status: r.status,
        builtin: r.builtin, lines: r.definition.lines })) };
    }));
  register(app, deps, "proposePostingRule", (ctx: ReqCtx<
    RuleProposalCreate>) => guarded(async () => {
    const p = await principalFor(ctx, ctx.body.entityId);
    await proposeRule(ctx.tx, p, stamp(ctx), ctx.body);
    return undefined;
  }));
  register(app, deps, "signOffPostingRule", (ctx: ReqCtx<unknown, Q,
    { ruleId: string; version: number }>) => guarded(async () => {
    const p = await principalFor(ctx, ctx.query.entityId);
    await signOffRule(ctx.tx, p, stamp(ctx), ctx.params.ruleId,
      ctx.params.version);
    return undefined;
  }));
}
