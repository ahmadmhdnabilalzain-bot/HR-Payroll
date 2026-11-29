import type {
  BalanceSheetQuery,
  CashQuery,
  CloseChecklistQuery,
  DimensionQuery,
  GeneralLedgerQuery,
  ProfitAndLossQuery,
  ReportId,
  TrialBalanceQuery,
} from "@payroll/contract";
import { dubaiDate } from "@payroll/engine";
import type { z } from "zod";
import type { AppDeps } from "../deps";
import { CsvReply, register, type App, type ReqCtx } from "../http/context";
import { guarded } from "../ledger/api-errors";
import { closeChecklist, NO_STATEMENT_LINES, type StatementLineSource }
  from "../ledger/reports/close";
import {
  asDocument,
  csvOfDoc,
  documentFor,
  type AnyQuery,
} from "../ledger/reports/documents";
import {
  balanceSheet,
  byDimension,
  cashView,
  generalLedger,
  profitAndLoss,
  trialBalance,
} from "../ledger/reports/read";
import { openScope, type ReportScope } from "../ledger/reports/scope";
import { toWire } from "../ledger/reports/wire";
import { assertReader, principalFor } from "../ledger/route-access";

type Q<T extends z.ZodType> = z.infer<T>;
type Format = { format?: "json" | "csv" | undefined };

/**
 * One report route: a reader of the entity, a scope at the ledger head
 * as it is now, then the JSON body, or the same figures as a CSV file
 * (read again through the document builder, so the file and the screen
 * agree). Reading writes nothing.
 */
async function scopeOf(ctx: ReqCtx, entityId: string): Promise<ReportScope> {
  const p = await principalFor(ctx, entityId);
  assertReader(p);
  const now = ctx.deps.now().toISOString();
  return openScope(ctx.tx, p, now, dubaiDate(now));
}

function reportRoute<Query extends Format & { entityId: string }, M>(
  app: App, deps: AppDeps, id: string, report: ReportId,
  build: (s: ReportScope, q: Query) => Promise<M>,
  shape: (m: M) => unknown, lines: StatementLineSource) {
  register(app, deps, id, (ctx: ReqCtx<unknown, Query>) =>
    guarded(async () => {
      const s = await scopeOf(ctx, ctx.query.entityId);
      if (ctx.query.format === "csv") {
        const doc = await documentFor(s, report, ctx.query as AnyQuery,
          lines);
        return new CsvReply(csvOfDoc(doc), `ledger-${report}.csv`);
      }
      return shape(await build(s, ctx.query));
    }));
}

const plain = (m: unknown) => toWire(m);

export function registerLedgerReportRoutes(app: App, deps: AppDeps,
  lines: StatementLineSource = NO_STATEMENT_LINES): void {
  reportRoute<Q<typeof TrialBalanceQuery>, unknown>(app, deps,
    "ledgerTrialBalance", "trial-balance", trialBalance, plain, lines);
  reportRoute<Q<typeof GeneralLedgerQuery>, unknown>(app, deps,
    "ledgerGeneralLedger", "general-ledger", generalLedger, plain, lines);
  reportRoute<Q<typeof DimensionQuery>, Awaited<ReturnType<
    typeof byDimension>>>(app, deps, "ledgerByDimension", "by-dimension",
  byDimension, ({ labels, rows, ...rest }) => toWire({ ...rest,
    rows: rows.map((r) => ({ ...r, label: labels.find((l) =>
      l.key === r.key)?.label ?? null })) }), lines);
  reportRoute<Q<typeof ProfitAndLossQuery>, unknown>(app, deps,
    "ledgerProfitAndLoss", "profit-and-loss", profitAndLoss, plain, lines);
  reportRoute<Q<typeof BalanceSheetQuery>, unknown>(app, deps,
    "ledgerBalanceSheet", "balance-sheet",
    (s, q) => balanceSheet(s, q.asOf), plain, lines);
  reportRoute<Q<typeof CashQuery>, unknown>(app, deps, "ledgerCashView",
    "cash", cashView, plain, lines);
  reportRoute<Q<typeof CloseChecklistQuery>, unknown>(app, deps,
    "ledgerCloseChecklist", "close-checklist",
    (s, q) => closeChecklist(s, q.period, lines), plain, lines);
  register(app, deps, "ledgerReportDocument", (ctx: ReqCtx<unknown,
    AnyQuery & { entityId: string }, { report: ReportId }>) =>
    guarded(async () => {
      const s = await scopeOf(ctx, ctx.query.entityId);
      return asDocument(await documentFor(s, ctx.params.report, ctx.query,
        lines));
    }));
}
