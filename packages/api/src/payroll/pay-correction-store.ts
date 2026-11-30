import type {
  ChainStep,
  PayCorrection,
  PayCorrectionEffect,
  PayCorrectionLine,
  PayCorrectionStep,
} from "@payroll/contract";
import { fils } from "@payroll/engine";
import type { Db } from "../db/db";
import { toMoney } from "../db/money";
import type { HandlerDeps } from "../deps";
import { ApiError } from "../http/errors";
import { sealerFor, type Sealer } from "../people/employees";

/**
 * Reads and views of the pay correction tables (spec 7a). Reason,
 * amounts, notes and effects are sealed; the lines and signatures are
 * separate tables.
 */
export interface CorrectionRow {
  id: string;
  company_id: string;
  pay_run_id: string;
  status: PayCorrection["status"];
  reason_enc: string;
  chain: ChainStep[];
  line_count: number;
  changes_salary_file: boolean;
  prepared_by: string;
  prepared_at: string;
  decided_by: string | null;
  decided_at: string | null;
  effects_enc: string | null;
}

export interface LineRow {
  id: string;
  correction_id: string;
  position: number;
  employee_id: string;
  kind: PayCorrectionLine["kind"];
  direction: PayCorrectionLine["direction"];
  on_file: boolean;
  body_enc: string;
}

/** A line with its amount opened: fils, signed by direction. */
export interface OpenLine {
  id: string;
  position: number;
  employeeId: string;
  kind: PayCorrectionLine["kind"];
  direction: PayCorrectionLine["direction"];
  onFile: boolean;
  amountFils: bigint;
  note: string | null;
}

interface SignRow { correction_id: string; step: number;
  signed_by: string; signed_at: string }

export const sealerOf = (tx: Db, deps: HandlerDeps, c: string,
  table: "pay_corrections" | "pay_correction_lines") =>
  sealerFor(tx, deps, c, table);

export async function loadCorrection(tx: Db, c: string, id: string,
  lock = false): Promise<CorrectionRow> {
  const [r] = await tx.query<CorrectionRow>(`SELECT * FROM pay_corrections
    WHERE company_id = $1 AND id = $2 ${lock ? "FOR UPDATE" : ""}`,
  [c, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

export async function openLines(tx: Db, deps: HandlerDeps, c: string,
  correctionId: string): Promise<OpenLine[]> {
  const rows = await tx.query<LineRow>(`SELECT * FROM pay_correction_lines
    WHERE company_id = $1 AND correction_id = $2 ORDER BY position`,
  [c, correctionId]);
  const s = await sealerOf(tx, deps, c, "pay_correction_lines");
  return rows.map((r) => {
    const b = JSON.parse(s.open("body_enc", r.id, r.body_enc)!) as
      { amountFils: string; note: string | null };
    return { id: r.id, position: r.position, employeeId: r.employee_id,
      kind: r.kind, direction: r.direction, onFile: r.on_file,
      amountFils: BigInt(b.amountFils), note: b.note };
  });
}

export async function stepsOf(tx: Db, c: string, r: CorrectionRow):
  Promise<PayCorrectionStep[]> {
  const signed = await tx.query<SignRow>(
    `SELECT correction_id, step, signed_by, signed_at
     FROM pay_correction_signoffs WHERE company_id = $1
     AND correction_id = $2 ORDER BY step`, [c, r.id]);
  return r.chain.map((s, i) => {
    const hit = signed.find((m) => m.step === i + 1);
    return { position: i + 1, who: s.who, mfaStepUp: s.mfaStepUp,
      signedBy: hit?.signed_by ?? null, signedAt: hit?.signed_at ?? null };
  });
}

/** Stored effect: the wire effect, with the amount kept in fils. */
export interface StoredEffect extends Omit<PayCorrectionEffect, "amount"> {
  amountFils: string;
}

export function effectsOf(s: Sealer, r: CorrectionRow):
  PayCorrectionEffect[] {
  if (r.effects_enc === null) return [];
  return (JSON.parse(s.open("details_enc", r.id, r.effects_enc)!) as
    StoredEffect[]).map(({ amountFils, ...e }) => ({ ...e,
    amount: toMoney(fils(BigInt(amountFils))) }));
}

export async function toView(tx: Db, deps: HandlerDeps, c: string,
  r: CorrectionRow): Promise<PayCorrection> {
  const lines = await openLines(tx, deps, c, r.id);
  const s = await sealerOf(tx, deps, c, "pay_corrections");
  const steps = await stepsOf(tx, c, r);
  const sum = (d: OpenLine["direction"]) => lines.filter((l) =>
    l.direction === d).reduce((n, l) => n + l.amountFils, 0n);
  return { id: r.id, payRunId: r.pay_run_id, status: r.status,
    reason: s.open("reason_enc", r.id, r.reason_enc)!,
    lines: lines.map((l) => ({ id: l.id, position: l.position,
      employeeId: l.employeeId, kind: l.kind, direction: l.direction,
      amount: toMoney(fils(l.amountFils)), onFile: l.onFile,
      note: l.note })),
    totalOwedToPeople: toMoney(fils(sum("owed-to-person"))),
    totalOwedBack: toMoney(fils(sum("owed-back"))),
    preparedBy: r.prepared_by, preparedAt: r.prepared_at, steps,
    next: steps.find((x) => x.signedBy === null)?.position ?? null,
    decidedBy: r.decided_by, decidedAt: r.decided_at,
    effects: effectsOf(s, r), changesSalaryFile: r.changes_salary_file };
}
