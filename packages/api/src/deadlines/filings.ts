import type { Filing, FilingKind, FilingPut } from "@payroll/contract";
import { ownerAudit } from "../audit/owner-audit";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { sealerFor, type Sealer } from "../people/employees";

/**
 * Payment records entered by a person (Ruling 12). The GPSSA amount
 * due is sealed with AAD `<company>:filings:amount_due_enc:<kind>:
 * <year>-<month>`; the audit never holds it.
 */
interface Row {
  kind: FilingKind;
  year: number;
  month: number;
  done_on: string;
  amount_due_enc: string | null;
  recorded_by: string;
  recorded_at: string;
}

const rowKey = (r: { kind: string; year: number; month: number }) =>
  `${r.kind}:${r.year}-${r.month}`;

function toFiling(s: Sealer, r: Row): Filing {
  return { kind: r.kind, period: { year: r.year, month: r.month },
    doneOn: r.done_on,
    amountDue: s.open("amount_due_enc", rowKey(r), r.amount_due_enc),
    recordedBy: r.recorded_by, recordedAt: r.recorded_at };
}

/** Every filing of the given years, decrypted. */
export async function filingsOf(tx: Db, deps: HandlerDeps, c: string,
  years: number[]): Promise<Filing[]> {
  const rows = await tx.query<Row>(`SELECT * FROM filings
    WHERE company_id = $1 AND year = ANY ($2::int[])
    ORDER BY year, month, kind`, [c, years]);
  const s = await sealerFor(tx, deps, c, "filings");
  return rows.map((r) => toFiling(s, r));
}

export async function listFilings(ctx: ReqCtx<unknown, { year: number }>)
  : Promise<{ items: Filing[] }> {
  return { items: await filingsOf(ctx.tx, ctx.deps, ctx.tenant!.companyId,
    [ctx.query.year]) };
}

type Params = { kind: FilingKind; year: number; month: number };

export async function putFiling(ctx: ReqCtx<FilingPut, unknown, Params>)
  : Promise<Filing> {
  const { tx, deps, body, params } = ctx;
  if (body.amountDue !== undefined && params.kind !== "gpssa") {
    throw new ApiError("FILING_AMOUNT_NOT_ALLOWED");
  }
  const c = ctx.tenant!.companyId;
  const s = await sealerFor(tx, deps, c, "filings");
  const at = deps.now().toISOString();
  const [row] = await tx.query<Row>(`INSERT INTO filings (company_id, kind,
      year, month, done_on, amount_due_enc, recorded_by, recorded_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    ON CONFLICT (company_id, kind, year, month) DO UPDATE SET
      done_on = EXCLUDED.done_on, amount_due_enc = EXCLUDED.amount_due_enc,
      recorded_by = EXCLUDED.recorded_by,
      recorded_at = EXCLUDED.recorded_at
    RETURNING *`, [c, params.kind, params.year, params.month, body.doneOn,
    s.seal("amount_due_enc", rowKey(params), body.amountDue ?? null),
    ctx.user!.id, at]);
  await ownerAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "filing.recorded", entityType: "filing", entityId: null,
    data: { kind: params.kind, year: params.year, month: params.month } });
  return toFiling(s, row!);
}
