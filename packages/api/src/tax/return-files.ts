import {
  VAT_EXPORT_NOTE,
  type DocumentRegister,
  type Vat201Export,
} from "@payroll/contract";
import { CsvReply, type ReqCtx } from "../http/context";
import { auditOf, vatAudit } from "./audit";
import { uploadChecklist } from "./checklist";
import { dueRule } from "./periods";
import { requireVatProfile } from "./profile";
import type { Db } from "../db/db";
import { ApiError } from "../http/errors";
import type { DocRow } from "./ledger-read";
import {
  isStale,
  loadReturnRow,
  toVatReturn,
  type ReturnRow,
} from "./return-eval";
import {
  documentRegister,
  documentRegisterCsv,
  vat201Csv,
  vat201Json,
} from "./return-export";

type ExportCtx = ReqCtx<unknown, { format?: "json" | "csv" | undefined },
  { id: string }>;

async function audited(ctx: ExportCtx, id: string,
  kind: "return" | "documents"): Promise<"json" | "csv"> {
  const format = ctx.query.format ?? "json";
  await vatAudit(ctx.tx, auditOf(ctx, "vat.return.exported", "vat-return",
    id, { format, exportOf: kind }));
  return format;
}

/**
 * The return as computed, or 409 when its documents changed since
 * (review I4) or its period left the calendar (N8): an export never
 * shows figures the ledger no longer has. A filed return exports as
 * filed: its period is closed to writes, and a claim withdrawn later
 * does not change what was filed.
 */
async function freshReturn(ctx: ExportCtx): Promise<ReturnRow> {
  const c = ctx.tenant!.companyId;
  const row = await loadReturnRow(ctx.tx, c, ctx.params.id);
  const profile = await requireVatProfile(ctx.tx, c);
  if (await isStale(ctx.tx, c, profile, row)) {
    throw new ApiError("RETURN_STALE");
  }
  return row;
}

/** The documents the return was computed from, by their stored ids. */
async function returnDocs(tx: Db, companyId: string, row: ReturnRow) {
  return tx.query<DocRow>(`SELECT * FROM vat_documents
    WHERE company_id = $1 AND id = ANY($2::uuid[]) ORDER BY tax_date, id`,
  [companyId, row.document_ids]);
}

/** The return's boxes as JSON or CSV (MFA; the row is loaded first). */
export async function exportReturn(ctx: ExportCtx)
  : Promise<Vat201Export | CsvReply> {
  const row = await freshReturn(ctx);
  const ret = toVatReturn(row);
  const format = await audited(ctx, ret.id, "return");
  if (format === "csv") {
    return new CsvReply(vat201Csv(ret), `vat201-${ret.periodStart}.csv`);
  }
  // As computed and filed, not the profile as it is now (review M2).
  return vat201Json(ret, { trn: row.trn, legalName: row.legal_name });
}

/** The supporting document register of the return's period. */
export async function exportDocuments(ctx: ExportCtx)
  : Promise<DocumentRegister | CsvReply> {
  const c = ctx.tenant!.companyId;
  const row = await freshReturn(ctx);
  const docs = await returnDocs(ctx.tx, c, row);
  const reg = documentRegister(row.period_start, docs);
  const format = await audited(ctx, row.id, "documents");
  if (format === "csv") {
    return new CsvReply(documentRegisterCsv(reg),
      `vat-documents-${row.period_start}.csv`);
  }
  return reg;
}

export async function returnChecklist(ctx: ReqCtx<unknown, unknown,
  { id: string }>) {
  const c = ctx.tenant!.companyId;
  const row = await loadReturnRow(ctx.tx, c, ctx.params.id);
  const profile = await requireVatProfile(ctx.tx, c);
  const ret = toVatReturn(row, await isStale(ctx.tx, c, profile, row));
  return { returnId: ret.id,
    items: uploadChecklist(ret, dueRule(ret.periodEnd).status),
    note: VAT_EXPORT_NOTE };
}
