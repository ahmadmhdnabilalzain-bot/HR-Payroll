import { GENESIS_HASH, eventHash } from "../audit/canonical";
import {
  CORRECTION_SELECT,
  correctionDiff,
  type CorrectionRowDb,
} from "../corrections/view";
import type { Db } from "../db/db";
import { toMoney, toSignedMoney } from "../db/money";
import type { HandlerDeps } from "../deps";
import type { ZipEntry } from "../export/zip";
import type { FileCtx } from "../files/files";
import { readFile } from "../files/files";
import { payslipsOfRun } from "../payroll/payslips";
import { sealerFor } from "../people/employees";
import { payslipPdfBytes } from "../verify/payslip-pdf";
import { loadContracts } from "../gate/contracts";

/** Loaders for the inspection pack's parts (one tenant transaction). */
export interface Scope { c: string; from: string; to: string;
  ids: Set<string>; numbers: Map<string, string> }

const safe = (s: string) => s.replace(/[^A-Za-z0-9._-]/g, "_");
const ym = (y: number, m: number) => `${y}-${String(m).padStart(2, "0")}`;
const startIdx = (d: string) => Number(d.slice(0, 4)) * 12 +
  Number(d.slice(5, 7));

interface Run { id: string; year: number; month: number }

export async function runsIn(tx: Db, s: Scope): Promise<Run[]> {
  return tx.query<Run>(`SELECT id, year, month FROM pay_runs
    WHERE company_id = $1 AND status = 'approved'
      AND year * 12 + month BETWEEN $2 AND $3
    ORDER BY year, month, approved_at, id`,
  [s.c, startIdx(s.from), startIdx(s.to)]);
}

export async function contractRows(tx: Db, deps: HandlerDeps, s: Scope) {
  const rows = await loadContracts(tx, deps, s.c, { year:
    Number(s.to.slice(0, 4)), month: Number(s.to.slice(5, 7)) }, [...s.ids]);
  return rows.map((r) => [s.numbers.get(r.employeeId) ?? "",
    toMoney(r.basic), toMoney(r.total), null, null]);
}

const EXT: Record<string, string> = { "application/pdf": "pdf",
  "image/png": "png", "image/jpeg": "jpg" };

export async function contractDocs(ctx: FileCtx, s: Scope)
  : Promise<ZipEntry[]> {
  const rows = await ctx.tx.query<{ id: string; employee_id: string;
    file_id: string }>(`SELECT id, employee_id, file_id FROM evidence_items
    WHERE company_id = $1 AND category = 'mohre-contract'
      AND superseded_by IS NULL AND employee_id = ANY ($2::uuid[])
    ORDER BY id`, [s.c, [...s.ids]]);
  const out: ZipEntry[] = [];
  for (const r of rows) {
    const f = await readFile(ctx, r.file_id, `evidence:${r.id}`);
    out.push({ path: `contracts/${safe(s.numbers.get(r.employee_id) ?? "")}` +
      `-${r.id}.${EXT[f.ref.mime] ?? "bin"}`, bytes: f.bytes });
  }
  return out;
}

export async function payslipParts(tx: Db, deps: HandlerDeps, s: Scope,
  runs: Run[]) {
  const register: (string | null)[][] = [];
  const pdfs: ZipEntry[] = [];
  for (const run of runs) {
    for (const p of await payslipsOfRun(tx, deps, s.c, run.id)) {
      if (!s.ids.has(p.employeeId)) continue;
      const n = s.numbers.get(p.employeeId) ?? "";
      register.push([ym(run.year, run.month), n, p.employeeName, p.gross,
        p.net, p.status ?? "current"]);
      const { bytes } = await payslipPdfBytes(tx, deps, s.c, p);
      pdfs.push({ path: `payslips/${ym(run.year, run.month)}/${safe(n)}-` +
        `${p.id}.pdf`, bytes });
    }
  }
  return { register, pdfs };
}

export async function sifParts(tx: Db, deps: HandlerDeps, s: Scope,
  runs: Run[]) {
  const rows = await tx.query<{ id: string; pay_run_id: string;
    file_name: string; text_enc: string; findings_enc: string }>(
    `SELECT id, pay_run_id, file_name, text_enc, findings_enc FROM sif_files
     WHERE company_id = $1 AND pay_run_id = ANY ($2::uuid[]) ORDER BY id`,
    [s.c, runs.map((r) => r.id)]);
  const seal = await sealerFor(tx, deps, s.c, "sif_files");
  return rows.map((r) => { const run = runs.find((x) =>
    x.id === r.pay_run_id)!; return { month: ym(run.year, run.month),
    fileName: r.file_name, text: seal.open("text_enc", r.id, r.text_enc)!,
    findings: JSON.parse(seal.open("findings_enc", r.id,
      r.findings_enc)!) }; });
}

interface Ev { seq: bigint; at: string; actor_user_id: string | null;
  action: string; entity_type: string; entity_id: string | null;
  data: Record<string, unknown>; prev_hash: string; hash: string }

/** Every event in the Dubai range (contiguous), with its certificate. */
export async function auditSlice(tx: Db, s: Scope) {
  const rows = await tx.query<Ev>(`SELECT * FROM audit_events
    WHERE company_id = $1 AND at >= ($2::date - interval '4 hours')
      AND at < ($3::date + interval '20 hours') ORDER BY seq`,
  [s.c, s.from, s.to]);
  const [head] = await tx.query<{ seq: bigint; hash: string }>(
    "SELECT seq, hash FROM audit_heads WHERE company_id = $1", [s.c]);
  const events = rows.map((r) => ({ seq: Number(r.seq), companyId: s.c,
    at: r.at, actorUserId: r.actor_user_id, action: r.action,
    entityType: r.entity_type, entityId: r.entity_id, data: r.data,
    prevHash: r.prev_hash, hash: r.hash }));
  let prev = events[0]?.prevHash ?? GENESIS_HASH;
  let ok = true;
  for (const e of events) {
    ok = ok && e.prevHash === prev && eventHash(prev, e) === e.hash;
    prev = e.hash;
  }
  return { events, certificate: { companyId: s.c,
    firstSeq: events[0]?.seq ?? null, lastSeq: events.at(-1)?.seq ?? null,
    prevHashBeforeSlice: events[0]?.prevHash ?? null,
    lastHash: events.at(-1)?.hash ?? null,
    headSeq: head === undefined ? 0 : Number(head.seq),
    headHash: head?.hash ?? GENESIS_HASH, chainVerified: ok,
    checked: events.length,
    formula: "sha256(prevHash + \"\\n\" + canonicalJson(event))" } };
}

export async function attendanceRows(tx: Db, s: Scope) {
  const rows = await tx.query<{ employee_id: string; date: string;
    clock_in: string; clock_out: string | null; minutes: number | null;
    source: string }>(`SELECT employee_id, date, clock_in, clock_out,
      minutes, source FROM attendance WHERE company_id = $1
      AND date BETWEEN $2 AND $3 AND employee_id = ANY ($4::uuid[])
    ORDER BY date, employee_id`, [s.c, s.from, s.to, [...s.ids]]);
  return rows.map((r) => [s.numbers.get(r.employee_id) ?? "", r.date,
    r.clock_in, r.clock_out, r.minutes === null ? null : String(r.minutes),
    r.source]);
}

export async function correctionRows(tx: Db, deps: HandlerDeps, s: Scope) {
  const rows = await tx.query<CorrectionRowDb>(`${CORRECTION_SELECT}
    WHERE c.company_id = $1 AND r.year * 12 + r.month BETWEEN $2 AND $3
    ORDER BY c.created_at, c.id`, [s.c, startIdx(s.from), startIdx(s.to)]);
  const out: (string | null)[][] = [];
  for (const r of rows) {
    for (const d of await correctionDiff(tx, deps, s.c, r)) {
      if (!s.ids.has(d.employeeId)) continue;
      for (const l of d.lines) {
        out.push([r.id, ym(r.year, r.month), r.category, r.status,
          s.numbers.get(d.employeeId) ?? "", l.code,
          toSignedMoney(l.delta)]);
      }
    }
  }
  return out;
}
