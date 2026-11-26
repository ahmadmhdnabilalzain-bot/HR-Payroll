import {
  VAT_EXPORT_NOTE,
  type DocumentRegister,
  type Vat201Export,
} from "@payroll/contract";
import { CsvReply, type ReqCtx } from "../http/context";
import { auditOf, vatAudit } from "./audit";
import { uploadChecklist } from "./checklist";
import { getTaxProfile } from "./profile";
import { loadReturnRow, periodDocs, toVatReturn } from "./return-eval";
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

/** The return's boxes as JSON or CSV (MFA; the row is loaded first). */
export async function exportReturn(ctx: ExportCtx)
  : Promise<Vat201Export | CsvReply> {
  const c = ctx.tenant!.companyId;
  const ret = toVatReturn(await loadReturnRow(ctx.tx, c, ctx.params.id));
  const profile = await getTaxProfile(ctx.tx, c);
  const format = await audited(ctx, ret.id, "return");
  if (format === "csv") {
    return new CsvReply(vat201Csv(ret), `vat201-${ret.periodStart}.csv`);
  }
  return vat201Json(ret, { trn: profile.trn ?? "", legalName:
    profile.legalName });
}

/** The supporting document register of the return's period. */
export async function exportDocuments(ctx: ExportCtx)
  : Promise<DocumentRegister | CsvReply> {
  const c = ctx.tenant!.companyId;
  const row = await loadReturnRow(ctx.tx, c, ctx.params.id);
  const docs = await periodDocs(ctx.tx, c, { start: row.period_start,
    end: row.period_end });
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
  const ret = toVatReturn(await loadReturnRow(ctx.tx,
    ctx.tenant!.companyId, ctx.params.id));
  return { returnId: ret.id, items: uploadChecklist(ret),
    note: VAT_EXPORT_NOTE };
}
