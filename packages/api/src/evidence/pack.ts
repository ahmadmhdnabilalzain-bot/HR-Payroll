import type { InspectionPack, PackRequest } from "@payroll/contract";
import { createHash } from "node:crypto";
import { ownerAudit } from "../audit/owner-audit";
import { daysBetween } from "../deadlines/status";
import { buildZip, type ZipEntry } from "../export/zip";
import { storeGeneratedFile } from "../files/generated";
import { readFile } from "../files/files";
import { BinaryReply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { activeKey, publicKeyPem, signWithCompanyKey } from "../verify/keys";
import { insertItem } from "./locker";
import { buildPackFiles, manifestMessage, manifestOf } from "./pack-files";
import type { PackData } from "./pack-files";
import * as load from "./pack-load";

/** Product defaults, not law. */
export const PACK_MAX_BYTES = 104_857_600;
export const PACK_MAX_DAYS = 366;

interface PackRow { id: string; from_date: string; to_date: string;
  parts: PackRequest["parts"]; employee_count: number; file_id: string;
  size: number; sha256: string; kid: string; evidence_id: string;
  created_by: string; created_at: string }

const toPack = (r: PackRow): InspectionPack => ({ id: r.id,
  from: r.from_date, to: r.to_date, parts: r.parts,
  employeeCount: r.employee_count, fileName: `inspection-pack-` +
    `${r.from_date}-${r.to_date}.zip`, size: r.size, sha256: r.sha256,
  kid: r.kid, createdBy: r.created_by, createdAt: r.created_at,
  evidenceId: r.evidence_id });

async function scopeOf(ctx: ReqCtx<PackRequest>): Promise<load.Scope> {
  const b = ctx.body;
  if (b.to < b.from) {
    throw new ApiError("VALIDATION_FAILED", undefined, { fields: ["to"] });
  }
  if (daysBetween(b.from, b.to) + 1 > PACK_MAX_DAYS) {
    throw new ApiError("PACK_RANGE_TOO_LONG");
  }
  const c = ctx.tenant!.companyId;
  const emps = await ctx.tx.query<{ id: string; number: string }>(
    "SELECT id, number FROM employees WHERE company_id = $1", [c]);
  const known = new Set(emps.map((e) => e.id));
  const ids = b.employeeIds ?? [...known];
  if (ids.some((id) => !known.has(id))) throw new ApiError("NOT_FOUND");
  return { c, from: b.from, to: b.to, ids: new Set(ids),
    numbers: new Map(emps.map((e) => [e.id, e.number])) };
}

async function gather(ctx: ReqCtx<PackRequest>, s: load.Scope, kid: string)
  : Promise<PackData> {
  const { tx, deps } = ctx;
  const has = (p: PackRequest["parts"][number]) =>
    ctx.body.parts.includes(p);
  const runs = await load.runsIn(tx, s);
  const slips = has("payslips") ? await load.payslipParts(tx, deps, s, runs)
    : { register: [], pdfs: [] };
  const audit = has("audit") ? await load.auditSlice(tx, s)
    : { events: [], certificate: {} };
  const [co] = await tx.query<{ name: string }>(
    "SELECT name FROM companies WHERE id = $1", [s.c]);
  return { companyName: co?.name ?? "", from: s.from, to: s.to,
    parts: ctx.body.parts, employeeCount: s.ids.size,
    generatedAt: deps.now().toISOString(), kid,
    contractRows: has("contracts") ? await load.contractRows(tx, deps, s)
      : [], contractDocs: has("contracts") ? await load.contractDocs(ctx, s)
      : [], registerRows: slips.register, payslipPdfs: slips.pdfs,
    sif: has("wps") ? await load.sifParts(tx, deps, s, runs) : [],
    auditEvents: audit.events, certificate: audit.certificate,
    attendanceRows: has("attendance") ? await load.attendanceRows(tx, s)
      : [], correctionRows: has("corrections")
      ? await load.correctionRows(tx, deps, s) : [] };
}

async function signedZip(ctx: ReqCtx<PackRequest>, d: PackData)
  : Promise<Uint8Array> {
  const files = buildPackFiles(d);
  const manifest = manifestOf(d, files);
  const sig = await signWithCompanyKey(ctx.tx, ctx.deps,
    ctx.tenant!.companyId, manifestMessage(manifest));
  const [k] = await ctx.tx.query<{ public_key: string }>(`SELECT public_key
    FROM verification_keys WHERE company_id = $1 AND kid = $2`,
  [ctx.tenant!.companyId, sig.kid]);
  const extra: ZipEntry[] = [
    { path: "manifest.json", bytes: manifest },
    { path: "manifest.sig", bytes: new TextEncoder().encode(
      `${Buffer.from(sig.signature).toString("base64")}\n`) },
    { path: "verification-key.pem", bytes: new TextEncoder().encode(
      publicKeyPem(new Uint8Array(Buffer.from(k!.public_key, "base64")))) }];
  return buildZip([...files, ...extra], ctx.deps.now());
}

const SELECT = `SELECT id, from_date, to_date, array_to_json(parts)
    AS parts, employee_count, file_id, size, sha256, kid, evidence_id,
    created_by, created_at FROM inspection_packs`;

/** POST /v1/inspection-packs (MFA): one signed ZIP, stored as evidence. */
export async function generatePack(ctx: ReqCtx<PackRequest>)
  : Promise<InspectionPack> {
  const { tx, deps } = ctx;
  const s = await scopeOf(ctx);
  const kid = (await activeKey(tx, deps, s.c)).kid;
  const zip = await signedZip(ctx, await gather(ctx, s, kid));
  if (zip.length > (deps.packMaxBytes ?? PACK_MAX_BYTES)) {
    throw new ApiError("PACK_TOO_LARGE");
  }
  const id = deps.newId();
  const at = deps.now().toISOString();
  const name = `inspection-pack-${s.from}-${s.to}.zip`;
  const file = await storeGeneratedFile(tx, deps, s.c, ctx.user!.id, name,
    "application/zip", zip, `inspection-pack:${id}`, ctx.onFailure);
  const evidenceId = deps.newId();
  await insertItem(tx, s.c, { id: evidenceId, category: "inspection-pack",
    label: `Inspection pack ${s.from} to ${s.to}`, fileId: file.id,
    by: ctx.user!.id, at });
  const sha = createHash("sha256").update(zip).digest("hex");
  await tx.query(`INSERT INTO inspection_packs (id,
      company_id, from_date, to_date, parts, employee_count, file_id, size,
      sha256, kid, evidence_id, created_by, created_at)
    VALUES ($1, $2, $3, $4, $5::text[], $6, $7, $8, $9, $10, $11, $12, $13)`,
  [id, s.c, s.from, s.to,
    `{${ctx.body.parts.join(",")}}`, s.ids.size, file.id, zip.length, sha,
    kid, evidenceId, ctx.user!.id, at]);
  await ownerAudit(tx, { companyId: s.c, at, actorUserId: ctx.user!.id,
    action: "inspection.pack-generated", entityType: "inspection-pack",
    entityId: id, data: { from: s.from, to: s.to, parts: ctx.body.parts,
      employeeCount: s.ids.size } });
  const [row] = await tx.query<PackRow>(`${SELECT} WHERE company_id = $1
    AND id = $2`, [s.c, id]);
  return toPack(row!);
}



export async function listPacks(ctx: ReqCtx) {
  const rows = await ctx.tx.query<PackRow>(`${SELECT} WHERE company_id = $1
    ORDER BY created_at DESC, id`, [ctx.tenant!.companyId]);
  return { items: rows.map(toPack) };
}

export async function downloadPack(ctx: ReqCtx<unknown, unknown,
  { id: string }>): Promise<BinaryReply> {
  const c = ctx.tenant!.companyId;
  const [r] = await ctx.tx.query<PackRow>(`${SELECT} WHERE company_id = $1
    AND id = $2`, [c, ctx.params.id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  const f = await readFile(ctx, r.file_id, `inspection-pack:${r.id}`);
  await ownerAudit(ctx.tx, { companyId: c, at: ctx.deps.now().toISOString(),
    actorUserId: ctx.user!.id, action: "inspection.pack-downloaded",
    entityType: "inspection-pack", entityId: r.id, data: { packId: r.id } });
  return new BinaryReply(f.bytes, "application/zip", toPack(r).fileName);
}
