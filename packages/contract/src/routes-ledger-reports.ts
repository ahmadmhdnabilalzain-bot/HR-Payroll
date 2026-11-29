import {
  BalanceSheet,
  BalanceSheetQuery,
  CashQuery,
  CashView,
  CloseChecklist,
  CloseChecklistQuery,
  DimensionQuery,
  DimensionReport,
  GeneralLedger,
  GeneralLedgerQuery,
  ProfitAndLoss,
  ProfitAndLossQuery,
  ReportDocument,
  ReportDocumentParams,
  ReportDocumentQuery,
  TrialBalance,
  TrialBalanceQuery,
} from "./ledger-reports";
import { ALL_ROLES, ten, type RouteDef } from "./route-def";

const csv = "text/csv-optional" as const;

/**
 * Finance slice D: reports, read only. Every role may call; a finance
 * grant on the named entity decides (spec 3.11), so a member with no
 * grant gets GRANT_REQUIRED. Amounts are withheld (null) for a reader
 * without `view-pay-cost`; `format=csv` answers the same figures as a
 * file, and `/document` the letterhead-ready data for PDF or Excel.
 */
export const LEDGER_REPORT_ROUTES: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "ledgerTrialBalance", method: "GET",
    path: "/v1/ledger/reports/trial-balance", query: TrialBalanceQuery,
    response: TrialBalance, contentType: csv }),
  ten(ALL_ROLES, { id: "ledgerGeneralLedger", method: "GET",
    path: "/v1/ledger/reports/general-ledger", query: GeneralLedgerQuery,
    response: GeneralLedger, contentType: csv }),
  ten(ALL_ROLES, { id: "ledgerByDimension", method: "GET",
    path: "/v1/ledger/reports/by-dimension", query: DimensionQuery,
    response: DimensionReport, contentType: csv }),
  ten(ALL_ROLES, { id: "ledgerProfitAndLoss", method: "GET",
    path: "/v1/ledger/reports/profit-and-loss",
    query: ProfitAndLossQuery, response: ProfitAndLoss,
    contentType: csv }),
  ten(ALL_ROLES, { id: "ledgerBalanceSheet", method: "GET",
    path: "/v1/ledger/reports/balance-sheet", query: BalanceSheetQuery,
    response: BalanceSheet, contentType: csv }),
  ten(ALL_ROLES, { id: "ledgerCashView", method: "GET",
    path: "/v1/ledger/reports/cash", query: CashQuery,
    response: CashView, contentType: csv }),
  ten(ALL_ROLES, { id: "ledgerCloseChecklist", method: "GET",
    path: "/v1/ledger/reports/close-checklist",
    query: CloseChecklistQuery, response: CloseChecklist,
    contentType: csv }),
  ten(ALL_ROLES, { id: "ledgerReportDocument", method: "GET",
    path: "/v1/ledger/reports/{report}/document",
    params: ReportDocumentParams, query: ReportDocumentQuery,
    response: ReportDocument }),
];
