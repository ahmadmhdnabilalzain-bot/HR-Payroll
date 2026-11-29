import type { Payment, SubmitPaymentInput } from "@payroll/contract";
import {
  PaymentError,
  channelFor,
  checkManifest,
  fils,
  parseChannelSetting,
  type ChannelSetting,
  type PackageManifest,
  type PaymentChannel,
} from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import type { Db } from "../db/db";
import { toMoney } from "../db/money";
import type { HandlerDeps } from "../deps";
import { Reply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { sealerFor } from "../people/employees";
import { loadRun } from "../payroll/pay-runs";
import { currentFile, isUsable, type FileRow } from "../payroll/sif-chain";
import { readChannel } from "./channel-setting";
import { fileHashOf, readFigures } from "./file-lines";

/**
 * Sending a run's issued file through the company's channel (LEDGER
 * 24cb). The API has no separate "issue" step: a file is issued when the
 * run is approved and its current stored file has no blocking finding
 * (`isUsable`). One send per run, ever (the table's key), and no cancel:
 * what a person did after the file left is a rectification (24az).
 *
 * Audit and logs carry words, counts and the file hash only: never the
 * reference, an account, a name, an amount or a secret.
 */
type IdCtx = ReqCtx<unknown, unknown, { id: string }>;

interface Row {
  file_id: string; channel: string; simulated: boolean;
  setting: ChannelSetting; reference: string; state: string;
  file_hash: string; line_count: number; total: bigint;
  submitted_by: string; submitted_at: string; file_name: string;
}

const refused = (e: unknown): ApiError => {
  if (!(e instanceof PaymentError)) throw e;
  if (e.code === "TOTALS_DIFFER" || e.code === "LINES_DIFFER") {
    return new ApiError("PAYMENT_FILE_MISMATCH");
  }
  if (e.code === "NEED_REFERENCE" || e.code === "BAD_REFERENCE") {
    return new ApiError("VALIDATION_FAILED", e.message,
      { field: "reference" });
  }
  throw e;
};

async function existing(tx: Db, c: string, runId: string):
  Promise<Row | null> {
  const [r] = await tx.query<Row>(
    `SELECT p.*, f.file_name FROM payment_submissions p
     JOIN sif_files f ON f.id = p.file_id
     WHERE p.company_id = $1 AND p.pay_run_id = $2`, [c, runId]);
  return r ?? null;
}

function view(r: Row, runId: string): Payment {
  return { payRunId: runId, fileId: r.file_id, fileName: r.file_name,
    channel: r.channel as Payment["channel"], simulated: r.simulated,
    reference: r.reference, state: r.state as Payment["state"],
    fileHash: r.file_hash, count: r.line_count,
    total: toMoney(fils(BigInt(r.total))), submittedBy: r.submitted_by,
    submittedAt: new Date(r.submitted_at).toISOString() };
}

async function textOf(tx: Db, deps: HandlerDeps, c: string, f: {
  id: string; text_enc: string }): Promise<string> {
  const s = await sealerFor(tx, deps, c, "sif_files");
  return s.open("text_enc", f.id, f.text_enc)!;
}

/** The refusal that names the first send (never its reference). */
function alreadySent(r: Row): ApiError {
  return new ApiError("PAYMENT_ALREADY_SENT", undefined, {
    channel: r.channel, file: r.file_name,
    submittedAt: new Date(r.submitted_at).toISOString() });
}

async function issuedFile(tx: Db, deps: HandlerDeps, c: string,
  runId: string): Promise<FileRow> {
  const run = await loadRun(tx, c, runId, true);
  if (run.status !== "approved") throw new ApiError("RUN_NOT_APPROVED");
  const f = await currentFile(tx, c, run.id);
  if (f === null || !(await isUsable(tx, deps, c, f))) {
    throw new ApiError("PAYMENT_NO_FILE");
  }
  return f;
}

export async function submitPayment(ctx: ReqCtx<SubmitPaymentInput,
  unknown, { id: string }>): Promise<Reply> {
  const { tx, deps } = ctx;
  const c = ctx.tenant!.companyId;
  const file = await issuedFile(tx, deps, c, ctx.params.id);
  const first = await existing(tx, c, file.pay_run_id);
  if (first !== null) throw alreadySent(first);
  const setting = (await readChannel(tx, c)).setting;
  const channel = channelFor(setting);
  const text = await textOf(tx, deps, c, file);
  const fig = readFigures(text);
  const total = fils(BigInt(file.total));
  const hash = fileHashOf(text);
  let manifest: PackageManifest;
  try {
    // The control record, the employee records and the stored total
    // must all agree before anything is sent.
    if (fig.scrCount !== fig.lines.length || fig.scrTotal !== total) {
      throw new PaymentError("TOTALS_DIFFER", "control record differs");
    }
    manifest = channel.prepare({ name: file.file_name, text, sha256: hash,
      lines: fig.lines }, { id: file.pay_run_id, count: fig.scrCount,
      total }).manifest;
  } catch (e) { throw refused(e); }
  let record;
  try {
    record = await channel.submit({ text, manifest },
      ctx.body.reference === undefined ? {}
        : { reference: ctx.body.reference });
  } catch (e) { throw refused(e); }
  const at = deps.now().toISOString();
  await tx.query(
    `INSERT INTO payment_submissions (company_id, pay_run_id, file_id,
       channel, simulated, setting, reference, state, file_hash,
       line_count, total, submitted_by, submitted_at)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11, $12,
       $13)`,
    [c, file.pay_run_id, file.id, record.channel, record.simulated,
      JSON.stringify(setting), record.reference, record.state, hash,
      manifest.count, manifest.total.toString(), ctx.user!.id, at]);
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "payment.sent", entityType: "payment", entityId: file.pay_run_id,
    data: { payChannel: record.channel, payState: record.state,
      paySimulated: record.simulated, fileHash: hash, fileName:
      file.file_name, count: manifest.count } });
  return new Reply(201, view((await existing(tx, c, file.pay_run_id))!,
    file.pay_run_id));
}

/** The manifest of what was sent, read back from the stored file. */
async function manifestOf(tx: Db, deps: HandlerDeps, c: string,
  r: Row, runId: string): Promise<PackageManifest> {
  const [f] = await tx.query<{ id: string; text_enc: string }>(
    "SELECT id, text_enc FROM sif_files WHERE company_id = $1 AND id = $2",
    [c, r.file_id]);
  const text = await textOf(tx, deps, c, f!);
  const fig = readFigures(text);
  const m: PackageManifest = { runId, fileName: r.file_name,
    fileHash: fileHashOf(text), count: fig.lines.length,
    total: fils(BigInt(r.total)), lines: fig.lines };
  // The stored hash proves this is the file that was sent.
  if (m.fileHash !== r.file_hash) throw new Error("sent file changed");
  checkManifest(m);
  return m;
}

export async function getPayment(ctx: IdCtx): Promise<Payment> {
  const { tx, deps } = ctx;
  const c = ctx.tenant!.companyId;
  const run = await loadRun(tx, c, ctx.params.id);
  const r = await existing(tx, c, run.id);
  if (r === null) throw new ApiError("PAYMENT_NOT_SENT");
  const parsed = parseChannelSetting(r.setting, [r.setting.id]);
  if (!parsed.ok) throw new Error("stored send setting is not valid");
  const channel: PaymentChannel = channelFor(parsed.setting);
  const manifest = await manifestOf(tx, deps, c, r, run.id);
  const report = await channel.status(r.reference, manifest);
  const funds = await channel.funds(manifest);
  const lines = report.lines.map((l) => ({ line: l.line,
    amount: toMoney(l.fils), state: l.state, reason: l.reason }));
  const n = (s: string) => lines.filter((l) => l.state === s).length;
  await appendAudit(tx, { companyId: c, at: deps.now().toISOString(),
    actorUserId: ctx.user!.id, action: "payment.status-read",
    entityType: "payment", entityId: run.id, data: {
      payChannel: r.channel as ChannelSetting["id"], count: lines.length,
      paidCount: n("paid"), rejectedCount: n("rejected"),
      pendingCount: n("pending") + n("accepted"),
      payFunds: funds.state } });
  return { ...view(r, run.id), lines, final: report.final,
    funds: funds.state };
}
