import type { z } from "zod";
import * as posting from "./ledger-posting";
import { LEDGER_EXPENSE_SCHEMAS } from "./registry-ledger-expense";
import { LEDGER_REPORT_SCHEMAS } from "./registry-ledger-reports";

/** Slice A1b's named schemas (OpenAPI components, EXAMPLES keys). */
const NAMES = ["JournalRead", "JournalReadList", "JournalDraftView",
  "PostedJournalResult", "PeriodReadList", "CloseRequestView",
  "IntegrityReport", "AnchorResult", "PostingRunResult",
  "PostingExceptionList", "PostingWorkerView", "RuleVersionList",
  "RepostResult"];

export const LEDGER_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries(NAMES.map((n) => {
    const s = (posting as Record<string, unknown>)[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType];
  }));
Object.assign(LEDGER_SCHEMAS, LEDGER_REPORT_SCHEMAS);
Object.assign(LEDGER_SCHEMAS, LEDGER_EXPENSE_SCHEMAS);
