import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import { importExpenseVat } from "../tax/expense-import";
import { createVatDocument } from "../tax/ledger";
import { updateVatDocument, voidVatDocument } from "../tax/ledger-edit";
import { listVatDocuments, loadVatDocument } from "../tax/ledger-read";
import { checkTrn } from "../tax/trn";

/** Plan 12 Task 7: the VAT ledger, expense import and TRN checks. */
export function registerVatLedgerRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "listVatDocuments", listVatDocuments);
  register(app, deps, "createVatDocument", createVatDocument);
  register(app, deps, "getVatDocument", (ctx) =>
    loadVatDocument(ctx.tx, ctx.tenant!.companyId, ctx.params.id));
  register(app, deps, "updateVatDocument", updateVatDocument);
  register(app, deps, "voidVatDocument", voidVatDocument);
  register(app, deps, "importExpenseVat", importExpenseVat);
  register(app, deps, "checkTrn", async (ctx) => checkTrn(ctx.body.trn));
}
