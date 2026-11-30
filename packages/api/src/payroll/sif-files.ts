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
import type { HandlerDeps } from "../deps";
import { sealerFor } from "../people/employees";
import {
  requireKind,
  sifStatementFor,
  wpsRouteState,
  type FileKind,
} from "../tenant/wps-route";
import { dubaiDate } from "../time/dubai";
import { signedOffAccounts } from "./account-corrections";
import { fileAdjustments } from "./pay-correction-file";
import { withCorrections } from "./payee-account";
import { loadRun, type RunRow } from "./pay-runs";
import { loadPolicy } from "./policy-store";
import { openSnapshot } from "./snapshot";
import { bankDrift, loadSifBatch } from "./sif";
import {
  blocking,
  currentFile,
  replacementOf,
  wasDownloaded,
  type FileRow as SifRow,
} from "./sif-chain";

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
 * file: it is never relabelled and never returned (404). The next
 * generate for the run makes a new file of the right kind that replaces
 * it (`reissue`).
 */
const kindOfRow = (r: Pick<SifRow, "file_name">): FileKind =>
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
    bankChangedSinceApproval: r.bank_drift, supersedes: r.supersedes,
    supersedesWasDownloaded: r.supersedes_downloaded,
    supersededBy: await replacementOf(tx, ctx.tenant!.companyId, r.id),
    heldLeftOut: await heldNow(tx, ctx.deps, ctx.tenant!.companyId,
      await loadRun(tx, ctx.tenant!.companyId, r.pay_run_id)),
  } as SifFile | SalaryFile;
}

/**
 * People of the run with no payment account still, after the signed-off
 * corrections are laid over the approved snapshot: they are left out of
 * the file (a count; never a name or an account).
 */
export async function heldNow(tx: Db, deps: HandlerDeps, companyId: string,
  run: RunRow): Promise<number> {
  const snap = await openSnapshot(tx, deps, companyId, run.id,
    run.snapshot_enc);
  const eff = withCorrections(snap.employees,
    (await signedOffAccounts(tx, deps, companyId, run.id)).accounts);
  return eff.filter((e) => e.bank === null).length;
}

/**
 * True when `userId` is a second person for the run: not the one who
 * prepared it and, when the run has a chain, a signer of a step after the
 * first (LEDGER 24bo). Pure over the two reads it makes.
 */
export async function isSecondPerson(tx: Db, companyId: string,
  run: Pick<RunRow, "id" | "created_by" | "chain">, userId: string)
  : Promise<boolean> {
  if (userId === run.created_by) return false;
  if (run.chain === null) return true;
  const rows = await tx.query(
    `SELECT 1 FROM pay_run_signoffs WHERE company_id = $1 AND
     pay_run_id = $2 AND signed_by = $3 AND step >= 2`,
    [companyId, run.id, userId]);
  return rows.length > 0;
}

/**
 * The gate on making a file while people are left out for want of an
 * account (24bj 2, LEDGER 24bo). Policy `hold` (the default): no file
 * while any such person is unresolved; resolve it through the signed-off
 * correction. Policy `manual` or `pay-next-month`: the amounts stay
 * out of the file by design, and the file is made by a second person.
 */
async function gateHeld(ctx: IdCtx, run: RunRow) {
  const c = ctx.tenant!.companyId;
  const held = await heldNow(ctx.tx, ctx.deps, c, run);
  if (held === 0) return { held, policy: null, second: false };
  const policy = (await loadPolicy(ctx.tx, c)).noAccountPolicy;
  if (policy === "hold") {
    throw new ApiError("FILE_HELD_PAYEES", undefined,
      { count: String(held) });
  }
  if (!(await isSecondPerson(ctx.tx, c, run, ctx.user!.id))) {
    throw new ApiError("FILE_SECOND_PERSON_REQUIRED");
  }
  return { held, policy, second: true };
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

/** Why a new file replaces the run's current one (see `reissueReason`). */
type Reissue = { prior: SifRow; reason: NonNullable<
  SifRow["supersede_reason"]> };

type Gate = Awaited<ReturnType<typeof gateHeld>>;

async function store(ctx: ReqCtx, runId: string, at: Date, kind: FileKind,
  re: Reissue | null, gate: Gate) {
  const { tx, deps } = ctx;
  const c = ctx.tenant!.companyId;
  const out = generate(await loadSifBatch(tx, deps, c, runId, at,
    kind === "plain"), kind);
  const fileName = kind === "plain" ? plainName(out.fileName)
    : out.fileName;
  const findings = validateSif(out.text, strictLayout, dubaiDate(at));
  const errors = findings.filter((f) => f.severity === "error").length;
  // Nothing is stored: a stored bad file would hold the run's place; a
  // refusal lets HR fix the data and try again.
  if (errors > 0) refuseErrors(kind, findings);
  const id = deps.newId();
  const replaced = re === null ? null
    : await wasDownloaded(tx, c, re.prior.id);
  const s = await sealerFor(tx, deps, c, "sif_files");
  await tx.query(
    `INSERT INTO sif_files (id, company_id, pay_run_id, file_name, total,
       text_enc, findings_enc, error_count, warning_count, created_by,
       created_at, bank_drift, supersedes, supersede_reason,
       supersedes_downloaded, corrections_applied, pay_corrections_applied)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,
       $15, $16, $17)`,
    [id, c, runId, fileName, out.total.toString(),
      s.seal("text_enc", id, out.text), s.seal("findings_enc", id,
        JSON.stringify(findings)), errors, findings.length - errors,
      ctx.user!.id, at.toISOString(),
      JSON.stringify(await bankDrift(tx, deps, c, runId)),
      re?.prior.id ?? null, re?.reason ?? null, replaced,
      (await signedOffAccounts(tx, deps, c, runId)).count,
      (await fileAdjustments(tx, deps, c, runId)).count]);
  await appendAudit(tx, { companyId: c, at: at.toISOString(),
    actorUserId: ctx.user!.id, action: `${KIND[kind].audit}.generated`,
    entityType: KIND[kind].entity, entityId: id, data: { fileName,
      errorCount: errors, warningCount: findings.length - errors,
      heldLeftOut: gate.held,
      ...(gate.policy === null ? {} : { heldPolicy: gate.policy,
        secondPerson: gate.second }) } });
  if (re !== null) {
    // The chain is in the audit trail: which file, why, and whether the
    // one it replaced had been downloaded (two may now be with the payer).
    await appendAudit(tx, { companyId: c, at: at.toISOString(),
      actorUserId: ctx.user!.id, action: `${KIND[kind].audit}.superseded`,
      entityType: KIND[kind].entity, entityId: id, data: {
        supersedes: re.prior.id, supersedeReason: re.reason,
        wasDownloaded: replaced === true } });
  }
  return id;
}

type IdCtx = ReqCtx<unknown, unknown, { id: string }>;

/**
 * Why the current file must be replaced, or null when it stands. The
 * route kind decides first: `required` and `unconfirmed` make the same
 * bytes (only the statement read at call time differs), so only a move
 * between the two file kinds needs a new file. Otherwise a
 * file made before the latest signed-off correction is out of date.
 */
export function reissueReason(prior: Pick<SifRow, "file_name" |
  "corrections_applied"> & { pay_corrections_applied?: number },
kind: FileKind, signedOff: number, payFile = 0):
  Reissue["reason"] | null {
  if (kindOfRow(prior) !== kind) return "route-changed";
  if (prior.corrections_applied < signedOff) return "account-corrected";
  return (prior.pay_corrections_applied ?? 0) < payFile ? "pay-corrected"
    : null;
}

/**
 * Approved runs only. A repeat returns the current file (200). A file
 * of the other kind (the route changed) or one made before a signed-off
 * account correction is replaced by a new one (201); the old one stays on
 * record, is no longer given out, and the audit entry says whether it
 * had been downloaded.
 */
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
  const prior = await currentFile(ctx.tx, c, run.id);
  const reason = prior === null ? null : reissueReason(prior, kind,
    (await signedOffAccounts(ctx.tx, ctx.deps, c, run.id)).count,
    (await fileAdjustments(ctx.tx, ctx.deps, c, run.id)).count);
  if (prior !== null && reason === null) {
    return new Reply(200, await toFile(ctx.tx, ctx, sameKind(prior, kind),
      kind, route));
  }
  // A route change after the file was downloaded replaces a file that may
  // be with the payer already: another person makes the second one.
  if (prior !== null && reason === "route-changed" &&
    prior.created_by === ctx.user!.id &&
    await wasDownloaded(ctx.tx, c, prior.id)) {
    throw new ApiError("FILE_SECOND_PERSON_REQUIRED");
  }
  const gate = await gateHeld(ctx, run);
  const id = await store(ctx, run.id, ctx.deps.now(), kind,
    prior === null || reason === null ? null : { prior, reason }, gate);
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
  // Only the run's current file is given out.
  if (await replacementOf(ctx.tx, c, r.id) !== null) {
    throw new ApiError("FILE_SUPERSEDED");
  }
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
