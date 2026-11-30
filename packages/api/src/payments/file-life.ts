import type {
  FileLife,
  FileLifeLine,
  FileReconcileInput,
  FileResultInput,
} from "@payroll/contract";
import { fils, parseAed, type Fils } from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import type { Db } from "../db/db";
import { toMoney } from "../db/money";
import type { HandlerDeps } from "../deps";
import { Refuse, Reply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { asApi } from "../ledger/api-errors";
import { queueClearingStep } from "../ledger/file-clearing";
import { sealerFor } from "../people/employees";
import { loadRun, type RunRow } from "../payroll/pay-runs";
import { currentFile, isUsable } from "../payroll/sif-chain";
import { dubaiDate } from "../time/dubai";
import {
  checkMarks,
  parseResultList,
  resolveLines,
  tally,
} from "./file-result";
import { readFigures } from "./file-lines";

/**
 * The pay file's life (spec 10.1, LEDGER 24bf), one row per step in
 * `file_life_steps`: issued, results, reconciled, closed; the send in
 * between is the payment channel's own record (`payment_submissions`).
 * A step is taken once (the table's key), in order, and never taken
 * back. Marking the results queues the file's release (2110 to 1090) and
 * the signed-off statement match queues the clearing to cash, each as an
 * outbox event posted by the worker; the amount is what the institution
 * paid, never a person's pay.
 *
 * Audit and logs carry words, counts and ids: never a reference, an
 * amount, a reason text, an account or a name.
 */
type IdCtx = ReqCtx<unknown, unknown, { id: string }>;
type Step = "issued" | "results" | "reconciled" | "closed";

interface StepRow {
  step: Step;
  file_id: string;
  done_by: string;
  done_at: string;
  details_enc: string | null;
  paid_count: number | null;
  returned_count: number | null;
  paid_fils: bigint | null;
  returned_fils: bigint | null;
  statement_fils: bigint | null;
}

const rule = (r: string, extra: Record<string, string | string[]> = {})
  : ApiError =>
  new ApiError("FILE_LIFE_RULE", undefined, { rule: r, ...extra });

const iso = (t: string) => new Date(t).toISOString();
const money = (v: bigint | number) => toMoney(fils(BigInt(v)));

async function stepsOf(tx: Db, c: string, runId: string):
  Promise<Map<Step, StepRow>> {
  const rows = await tx.query<StepRow>(
    `SELECT step, file_id, done_by, done_at, details_enc, paid_count,
       returned_count, paid_fils, returned_fils, statement_fils
     FROM file_life_steps WHERE company_id = $1 AND pay_run_id = $2`,
    [c, runId]);
  return new Map(rows.map((r) => [r.step, r]));
}

interface Sent { channel: string; reference: string; submitted_by: string;
  submitted_at: string }

async function sentOf(tx: Db, c: string, runId: string):
  Promise<Sent | null> {
  const [r] = await tx.query<Sent>(
    `SELECT channel, reference, submitted_by, submitted_at
     FROM payment_submissions WHERE company_id = $1 AND pay_run_id = $2`,
    [c, runId]);
  return r ?? null;
}

/**
 * The returned lines whose rectification is paid and matched to the
 * statement (an Other payment of kind rejected-line, status paid).
 */
export async function settledReturnedLines(tx: Db, c: string,
  runId: string): Promise<ReadonlySet<number>> {
  const rows = await tx.query<{ returned_line: number }>(
    `SELECT p.returned_line FROM other_payments p
     JOIN other_payment_statement_matches m ON m.company_id = p.company_id
       AND m.other_payment_id = p.id
     WHERE p.company_id = $1 AND p.linked_pay_run_id = $2
       AND p.rect_kind = 'rejected-line' AND p.status = 'paid'
       AND p.returned_line IS NOT NULL`, [c, runId]);
  return new Set(rows.map((r) => r.returned_line));
}

interface FileRowLite { id: string; file_name: string; total: bigint;
  text_enc: string }

async function fileOf(tx: Db, c: string, id: string): Promise<FileRowLite> {
  const [f] = await tx.query<FileRowLite>(
    `SELECT id, file_name, total, text_enc FROM sif_files
     WHERE company_id = $1 AND id = $2`, [c, id]);
  if (f === undefined) throw new ApiError("NOT_FOUND");
  return f;
}

async function linesOf(tx: Db, deps: HandlerDeps, c: string,
  r: StepRow | undefined, runId: string): Promise<FileLifeLine[]> {
  if (r === undefined || r.details_enc === null) return [];
  const s = await sealerFor(tx, deps, c, "file_life_steps");
  const raw = JSON.parse(s.open("details_enc", runId, r.details_enc)!) as
    { line: number; fils: string; state: "paid" | "returned";
      reason: string }[];
  return raw.map((l) => ({ line: l.line, amount: money(BigInt(l.fils)),
    state: l.state, reason: l.reason }));
}

function stateOf(s: Map<Step, StepRow>, sent: Sent | null)
  : FileLife["state"] {
  if (!s.has("issued")) return "not-issued";
  if (s.has("closed")) return "closed";
  if (s.has("reconciled")) return "reconciled";
  const res = s.get("results");
  if (res !== undefined) {
    return (res.returned_count ?? 0) > 0 ? "returned" : "paid";
  }
  return sent === null ? "issued" : "submitted";
}

async function view(tx: Db, deps: HandlerDeps, c: string, run: RunRow)
  : Promise<FileLife> {
  const s = await stepsOf(tx, c, run.id);
  const sent = await sentOf(tx, c, run.id);
  const issued = s.get("issued");
  const file = issued !== undefined ? await fileOf(tx, c, issued.file_id)
    : await (async () => {
      const f = await currentFile(tx, c, run.id);
      return f === null ? null : await fileOf(tx, c, f.id);
    })();
  const res = s.get("results");
  const lines = await linesOf(tx, deps, c, res, run.id);
  const settled = res === undefined ? new Set<number>()
    : await settledReturnedLines(tx, c, run.id);
  const refusals = await tx.query<{ attempted_by: string;
    attempted_at: string }>(
    `SELECT attempted_by, attempted_at FROM file_issue_refusals
     WHERE company_id = $1 AND pay_run_id = $2
     ORDER BY attempted_at, id`, [c, run.id]);
  const who = (r: StepRow | undefined) => r === undefined ? null
    : { by: r.done_by, at: iso(r.done_at) };
  return { payRunId: run.id, fileId: file?.id ?? null,
    fileName: file?.file_name ?? null,
    total: file === null ? null : money(file.total),
    state: stateOf(s, sent), issued: who(issued),
    submitted: sent === null ? null : { by: sent.submitted_by,
      at: iso(sent.submitted_at), channel: sent.channel,
      reference: sent.reference },
    results: res === undefined ? null : { ...who(res)!,
      paidCount: res.paid_count ?? 0, returnedCount: res.returned_count ?? 0,
      paid: money(res.paid_fils ?? 0n),
      returned: money(res.returned_fils ?? 0n), lines },
    reconciled: s.get("reconciled") === undefined ? null
      : { ...who(s.get("reconciled"))!,
        statement: money(s.get("reconciled")!.statement_fils ?? 0n) },
    closed: who(s.get("closed")),
    returnedOpen: lines.filter((l) => l.state === "returned" &&
      !settled.has(l.line)).length,
    refusedIssues: refusals.map((r) => ({ by: r.attempted_by,
      at: iso(r.attempted_at) })) };
}

export async function getFileLife(ctx: IdCtx): Promise<FileLife> {
  const { tx, deps } = ctx;
  const c = ctx.tenant!.companyId;
  const run = await loadRun(tx, c, ctx.params.id);
  const out = await view(tx, deps, c, run);
  await appendAudit(tx, { companyId: c, at: deps.now().toISOString(),
    actorUserId: ctx.user!.id, action: "file-life.read",
    entityType: "file-life", entityId: run.id,
    data: { count: out.results?.lines.length ?? 0 } });
  return out;
}

/** Who checked or signed off the run after its maker. */
async function blockersOf(tx: Db, c: string, run: RunRow): Promise<string[]> {
  const rows = await tx.query<{ signed_by: string }>(
    `SELECT signed_by FROM pay_run_signoffs WHERE company_id = $1
       AND pay_run_id = $2 AND step >= 2`, [c, run.id]);
  const out = rows.map((r) => r.signed_by);
  if (run.approved_by !== null) out.push(run.approved_by);
  return out;
}

async function put(tx: Db, c: string, runId: string, step: Step,
  fileId: string, by: string, at: string,
  extra: Partial<Pick<StepRow, "details_enc" | "paid_count" |
    "returned_count" | "paid_fils" | "returned_fils" |
    "statement_fils">> = {}): Promise<void> {
  await tx.query(
    `INSERT INTO file_life_steps (company_id, pay_run_id, step, file_id,
       done_by, done_at, details_enc, paid_count, returned_count,
       paid_fils, returned_fils, statement_fils)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [c, runId, step, fileId, by, at, extra.details_enc ?? null,
      extra.paid_count ?? null, extra.returned_count ?? null,
      extra.paid_fils?.toString() ?? null,
      extra.returned_fils?.toString() ?? null,
      extra.statement_fils?.toString() ?? null]);
}

async function done(ctx: IdCtx, run: RunRow, step: Step,
  fileId: string, at: string, data: Record<string, unknown> = {}) {
  await appendAudit(ctx.tx, { companyId: run.company_id, at,
    actorUserId: ctx.user!.id, action: `file-life.${step}`,
    entityType: "file-life", entityId: run.id,
    data: { lifeStep: step, fileId, ...data } });
}

/**
 * Marks the run's current file as issued: handed to the payer. One per
 * run: a second attempt is refused, kept on record and audited, and
 * names the first file. The issuer is none of the people who checked or
 * signed off the run. After this nothing is taken back.
 */
export async function issueFile(ctx: IdCtx): Promise<Reply | Refuse> {
  const { tx, deps } = ctx;
  const c = ctx.tenant!.companyId;
  const run = await loadRun(tx, c, ctx.params.id, true);
  if (run.status !== "approved") throw new ApiError("RUN_NOT_APPROVED");
  const at = deps.now().toISOString();
  const first = (await stepsOf(tx, c, run.id)).get("issued");
  if (first !== undefined) {
    const f = await fileOf(tx, c, first.file_id);
    await tx.query(
      `INSERT INTO file_issue_refusals (id, company_id, pay_run_id,
         first_file_id, attempted_by, attempted_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [deps.newId(), c, run.id, first.file_id, ctx.user!.id, at]);
    await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
      action: "file-life.issue-refused", entityType: "file-life",
      entityId: run.id, data: { lifeStep: "issued", lifeRule:
        "already-issued", firstFile: first.file_id } });
    return new Refuse(new ApiError("FILE_ALREADY_ISSUED", undefined, {
      file: f.file_name, issuedAt: iso(first.done_at) }));
  }
  const file = await currentFile(tx, c, run.id);
  if (file === null || !(await isUsable(tx, deps, c, file))) {
    throw new ApiError("PAYMENT_NO_FILE");
  }
  if ((await blockersOf(tx, c, run)).includes(ctx.user!.id)) {
    throw rule("issuer-signed");
  }
  await put(tx, c, run.id, "issued", file.id, ctx.user!.id, at);
  await done(ctx, run, "issued", file.id, at);
  return new Reply(201, await view(tx, deps, c, run));
}

async function lineSet(tx: Db, deps: HandlerDeps, c: string, fileId: string) {
  const f = await fileOf(tx, c, fileId);
  const s = await sealerFor(tx, deps, c, "sif_files");
  const fig = readFigures(s.open("text_enc", f.id, f.text_enc)!);
  return fig.lines;
}

/**
 * Records what the institution did with each line: typed marks or a
 * pasted list; a line not named is paid. The file must have been issued
 * and sent. The paid total is queued as the file's release (2110 to
 * 1090); returned lines stay owed in 2110 until their rectification.
 */
export async function recordFileResult(ctx: ReqCtx<FileResultInput,
  unknown, { id: string }>): Promise<Reply> {
  const { tx, deps, body } = ctx;
  const c = ctx.tenant!.companyId;
  const run = await loadRun(tx, c, ctx.params.id, true);
  const s = await stepsOf(tx, c, run.id);
  const issued = s.get("issued");
  if (issued === undefined) throw rule("not-issued");
  if (s.has("results")) throw rule("results-recorded");
  if ((await sentOf(tx, c, run.id)) === null) throw rule("not-submitted");
  const file = await lineSet(tx, deps, c, issued.file_id);
  const known = new Set(file.map((l) => l.line));
  const parsed = body.list !== undefined
    ? parseResultList(body.list, known)
    : checkMarks(body.marks ?? [], known);
  if (parsed.bad.length > 0) {
    throw rule("result-list-bad", { rows: parsed.bad.slice(0, 50)
      .map(String) });
  }
  const { lines, needReason } = resolveLines(file, parsed.marks);
  if (needReason.length > 0) {
    throw rule("result-list-bad", { rows: needReason.slice(0, 50)
      .map((n) => `line ${String(n)}`), reason: "needed" });
  }
  const t = tally(lines);
  const at = deps.now().toISOString();
  const sealer = await sealerFor(tx, deps, c, "file_life_steps");
  await put(tx, c, run.id, "results", issued.file_id, ctx.user!.id, at, {
    details_enc: sealer.seal("details_enc", run.id, JSON.stringify(
      lines.map((l) => ({ line: l.line, fils: l.fils.toString(),
        state: l.state, reason: l.reason })))),
    paid_count: t.paidCount, returned_count: t.returnedCount,
    paid_fils: t.paid, returned_fils: t.returned });
  await done(ctx, run, "results", issued.file_id, at, { count: lines.length,
    paidCount: t.paidCount, returnedCount: t.returnedCount });
  if (t.paid > 0n) await clearing(tx, deps, c, run, issued.file_id,
    "salary-file-release", t.paid, at);
  return new Reply(201, await view(tx, deps, c, run));
}

async function clearing(tx: Db, deps: HandlerDeps, c: string, run: RunRow,
  fileId: string, event: "salary-file-release" | "statement-match",
  amount: bigint, at: string): Promise<void> {
  try {
    await queueClearingStep(tx, deps, c, { event, fileId, amount,
      date: dubaiDate(new Date(at)), by: run.created_by,
      signedOffBy: run.approved_by ?? run.created_by }, at);
  } catch (e) {
    throw asApi(e);
  }
}

/**
 * The statement match, signed off: the statement's debit for the file
 * must equal what the institution paid, by someone other than who
 * recorded the results. Queues the clearing of 1090 to the mode's cash
 * side (nothing to clear when every line came back).
 */
export async function reconcileFile(ctx: ReqCtx<FileReconcileInput,
  unknown, { id: string }>): Promise<Reply> {
  const { tx, deps, body } = ctx;
  const c = ctx.tenant!.companyId;
  const run = await loadRun(tx, c, ctx.params.id, true);
  const s = await stepsOf(tx, c, run.id);
  const res = s.get("results");
  if (!s.has("issued")) throw rule("not-issued");
  if (res === undefined) throw rule("no-results");
  if (s.has("reconciled")) throw rule("already-reconciled");
  // The person who recorded the results does not reconcile them.
  if (res.done_by === ctx.user!.id) throw new ApiError("SOD_VIOLATION");
  const paid = BigInt(res.paid_fils ?? 0n);
  const debit: Fils = parseAed(body.statementDebit);
  // An all-returned file paid nothing: the statement shows no debit.
  if (debit !== paid) throw rule("statement-differs");
  const at = deps.now().toISOString();
  await put(tx, c, run.id, "reconciled", res.file_id, ctx.user!.id, at,
    { statement_fils: debit });
  await done(ctx, run, "reconciled", res.file_id, at);
  if (paid > 0n) {
    await clearing(tx, deps, c, run, res.file_id, "statement-match", paid,
      at);
  }
  return new Reply(201, await view(tx, deps, c, run));
}

/**
 * Closes the run's file: reconciled, every returned line settled by a
 * paid rectification, and by a person who did not issue the file.
 */
export async function closeFile(ctx: IdCtx): Promise<Reply> {
  const { tx, deps } = ctx;
  const c = ctx.tenant!.companyId;
  const run = await loadRun(tx, c, ctx.params.id, true);
  const s = await stepsOf(tx, c, run.id);
  const issued = s.get("issued");
  if (s.has("closed")) throw rule("already-closed");
  if (issued === undefined) throw rule("not-issued");
  if (!s.has("results")) throw rule("no-results");
  if (issued.done_by === ctx.user!.id) throw rule("closer-issued");
  if (!s.has("reconciled")) throw rule("not-reconciled");
  const lines = await linesOf(tx, deps, c, s.get("results"), run.id);
  const settled = await settledReturnedLines(tx, c, run.id);
  const open = lines.filter((l) => l.state === "returned" &&
    !settled.has(l.line)).length;
  if (open > 0) throw rule("returned-open", { count: String(open) });
  const at = deps.now().toISOString();
  await put(tx, c, run.id, "closed", issued.file_id, ctx.user!.id, at);
  await done(ctx, run, "closed", issued.file_id, at);
  return new Reply(201, await view(tx, deps, c, run));
}
