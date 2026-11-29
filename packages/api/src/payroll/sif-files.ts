import {
  SALARY_FILE_STATEMENT,
  type Finding,
  type SalaryFile,
  type SifFile,
} from "@payroll/contract";
import { EngineError, fils, type WpsRoute } from "@payroll/engine";
import { generateSif, strictLayout, validateSif } from "@payroll/wps";
import { appendAudit } from "../audit/audit";
import { looksSensitive } from "../audit/allowlist";
import type { Db } from "../db/db";
import { toMoney } from "../db/money";
import { FileReply, Reply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { sealerFor } from "../people/employees";
import {
  requireKind,
  sifStatementFor,
  wpsRouteState,
  type FileKind,
} from "../tenant/wps-route";
import { dubaiDate } from "../time/dubai";
import { loadRun } from "./pay-runs";
import { bankDrift, loadSifBatch } from "./sif";

interface SifRow {
  id: string;
  pay_run_id: string;
  file_name: string;
  total: bigint;
  text_enc: string;
  findings_enc: string;
  error_count: number;
  warning_count: number;
  created_at: string;
  bank_drift: string[];
}

/**
 * The two names of one stored file (`fileKindOf` maps a route to one).
 * `sif` is the file of a route whose file is computed: `required`, and
 * `unconfirmed`, whose record carries the not-confirmed statement (the
 * text is the same bytes). `plain` is the file of `excluded`: the sample
 * layout under a neutral path, file name, statement and audit entry,
 * with no authority named. Each kind answers only for its own routes
 * (404 otherwise, with no reason given).
 */
const KIND = {
  sif: { entity: "sif-file", audit: "sif" },
  plain: { entity: "salary-file", audit: "salary-file" },
} as const;

const plainName = (n: string): string => n.replace(/\.SIF$/, ".txt");

/**
 * A stored file belongs to the kind it was made for, which its name
 * shows. After a route change the other kind's file is not this kind's
 * file: it is never relabelled and never returned (404). Making a new
 * file for the run after a change is not built (one file per run).
 */
const kindOfRow = (r: SifRow): FileKind =>
  r.file_name.endsWith(".txt") ? "plain" : "sif";

function sameKind(r: SifRow, kind: FileKind): SifRow {
  if (kindOfRow(r) !== kind) throw new ApiError("NOT_FOUND");
  return r;
}

/**
 * A finding's value quotes the file (an IBAN, a labour id, an amount);
 * the metadata route needs no MFA, so such values are hidden there.
 */
function shown(f: Finding): Finding {
  return looksSensitive(f.value) ? { ...f, value: "(hidden)" } : f;
}

async function toFile(tx: Db, ctx: ReqCtx, r: SifRow, kind: FileKind,
  route: WpsRoute): Promise<SifFile | SalaryFile> {
  const s = await sealerFor(tx, ctx.deps, ctx.tenant!.companyId,
    "sif_files");
  const findings = JSON.parse(s.open("findings_enc", r.id,
    r.findings_enc)!) as Finding[];
  return { id: r.id, payRunId: r.pay_run_id, fileName: r.file_name,
    total: toMoney(fils(BigInt(r.total))), createdAt: r.created_at,
    findings: findings.map(shown), errorCount: r.error_count,
    warningCount: r.warning_count, statement: kind === "plain"
      ? SALARY_FILE_STATEMENT : sifStatementFor(route),
    bankChangedSinceApproval: r.bank_drift } as SifFile | SalaryFile;
}

async function byRun(tx: Db, companyId: string, runId: string) {
  const [r] = await tx.query<SifRow>(
    "SELECT * FROM sif_files WHERE company_id = $1 AND pay_run_id = $2",
    [companyId, runId]);
  return r ?? null;
}

export async function loadSif(tx: Db, companyId: string, id: string) {
  const [r] = await tx.query<SifRow>(
    "SELECT * FROM sif_files WHERE company_id = $1 AND id = $2",
    [companyId, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

function generate(batch: Parameters<typeof generateSif>[0],
  kind: FileKind) {
  try {
    return generateSif(batch);
  } catch (e) {
    if (!(e instanceof EngineError)) throw e;
    // The plain route has no SIF in its wording, so its refusal does
    // not use the SIF code either.
    throw new ApiError(kind === "plain" ? "ENGINE_REFUSED"
      : "SIF_GENERATION_FAILED", undefined, { engineCode: e.code });
  }
}

/**
 * What stops a file: an error finding, and a failed IBAN check whatever
 * severity it was stored with (a file made before the check was an error
 * recorded it as a warning).
 */
const blocking = (f: Finding): boolean =>
  f.severity === "error" || f.code === "IBAN_CHECKSUM";

/**
 * A file with a blocking finding is not a valid file: it is not made,
 * and one already stored is not given out. The answer names each
 * finding's code and place, never its value (an IBAN, an amount).
 */
function refuseErrors(kind: FileKind, findings: readonly Finding[]): never {
  const errors = findings.filter(blocking);
  throw new ApiError(kind === "plain" ? "ENGINE_REFUSED"
    : "SIF_GENERATION_FAILED", "The file has errors; fix them first",
  { engineCode: "FILE_HAS_ERRORS", errors: errors.slice(0, 50).map((f) =>
    ({ code: f.code, line: String(f.line), field: String(f.field ?? "") })) });
}

async function store(ctx: ReqCtx, runId: string, at: Date, kind: FileKind) {
  const { tx, deps } = ctx;
  const c = ctx.tenant!.companyId;
  const out = generate(await loadSifBatch(tx, deps, c, runId, at,
    kind === "plain"), kind);
  const fileName = kind === "plain" ? plainName(out.fileName)
    : out.fileName;
  const findings = validateSif(out.text, strictLayout, dubaiDate(at));
  const errors = findings.filter((f) => f.severity === "error").length;
  // Nothing is stored: one file per run, so a stored bad file would
  // strand the run; a refusal lets HR fix the data and try again.
  if (errors > 0) refuseErrors(kind, findings);
  const id = deps.newId();
  const s = await sealerFor(tx, deps, c, "sif_files");
  await tx.query(
    `INSERT INTO sif_files (id, company_id, pay_run_id, file_name, total,
       text_enc, findings_enc, error_count, warning_count, created_by,
       created_at, bank_drift)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [id, c, runId, fileName, out.total.toString(),
      s.seal("text_enc", id, out.text), s.seal("findings_enc", id,
        JSON.stringify(findings)), errors, findings.length - errors,
      ctx.user!.id, at.toISOString(),
      JSON.stringify(await bankDrift(tx, deps, c, runId))]);
  await appendAudit(tx, { companyId: c, at: at.toISOString(),
    actorUserId: ctx.user!.id, action: `${KIND[kind].audit}.generated`,
    entityType: KIND[kind].entity, entityId: id, data: { fileName,
      errorCount: errors, warningCount: findings.length - errors } });
  return id;
}

type IdCtx = ReqCtx<unknown, unknown, { id: string }>;

/** Approved runs only; one file per run (a repeat returns it, 200). */
async function generateFile(ctx: IdCtx, kind: FileKind): Promise<Reply> {
  const c = ctx.tenant!.companyId;
  const route = await requireKind(ctx.tx, c, kind);
  // The route drives the file made here: say so when it is the default.
  if (!(await wpsRouteState(ctx.tx, c)).chosen) {
    ctx.deps.log({ requestId: ctx.requestId,
      event: "tenant.wps-route.unset", companyId: c, appliedDefault: route,
      for: "file-generation" });
  }
  const run = await loadRun(ctx.tx, c, ctx.params.id, true);
  if (run.status !== "approved") throw new ApiError("RUN_NOT_APPROVED");
  const prior = await byRun(ctx.tx, c, run.id);
  if (prior !== null) return new Reply(200, await toFile(ctx.tx, ctx,
    sameKind(prior, kind), kind, route));
  const id = await store(ctx, run.id, ctx.deps.now(), kind);
  return new Reply(201, await toFile(ctx.tx, ctx,
    await loadSif(ctx.tx, c, id), kind, route));
}

async function getFile(ctx: IdCtx, kind: FileKind) {
  const c = ctx.tenant!.companyId;
  const route = await requireKind(ctx.tx, c, kind);
  return toFile(ctx.tx, ctx, sameKind(await loadSif(ctx.tx, c,
    ctx.params.id), kind), kind, route);
}

/** The file text (MFA route); every download is audited. */
async function downloadFile(ctx: IdCtx, kind: FileKind):
  Promise<FileReply> {
  const c = ctx.tenant!.companyId;
  await requireKind(ctx.tx, c, kind);
  const r = sameKind(await loadSif(ctx.tx, c, ctx.params.id), kind);
  const s = await sealerFor(ctx.tx, ctx.deps, c, "sif_files");
  // A file stored before generation refused errors is not given out.
  const stored = JSON.parse(s.open("findings_enc", r.id,
    r.findings_enc)!) as Finding[];
  if (r.error_count > 0 || stored.some(blocking)) {
    refuseErrors(kind, stored);
  }
  await appendAudit(ctx.tx, { companyId: c,
    at: ctx.deps.now().toISOString(), actorUserId: ctx.user!.id,
    action: `${KIND[kind].audit}.downloaded`,
    entityType: KIND[kind].entity, entityId: r.id,
    data: { fileName: r.file_name } });
  return new FileReply(s.open("text_enc", r.id, r.text_enc)!, r.file_name);
}

export const generateSifFile = (ctx: IdCtx) => generateFile(ctx, "sif");
export const getSifFile = (ctx: IdCtx) => getFile(ctx, "sif");
export const downloadSifFile = (ctx: IdCtx) => downloadFile(ctx, "sif");
export const generateSalaryFile = (ctx: IdCtx) =>
  generateFile(ctx, "plain");
export const getSalaryFile = (ctx: IdCtx) => getFile(ctx, "plain");
export const downloadSalaryFile = (ctx: IdCtx) =>
  downloadFile(ctx, "plain");
