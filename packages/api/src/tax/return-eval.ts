import {
  TAX_NOT_ADVICE,
  VAT201_LAYOUT_NOTE,
  type VatReturn,
  type VatReturnInputs,
} from "@payroll/contract";
import { computeVat201, type VatPeriod } from "@payroll/engine";
import { canonicalJson, sha256Hex } from "../audit/canonical";
import type { Db } from "../db/db";
import { ApiError } from "../http/errors";
import { mismatchedDocuments } from "./employee-expense";
import type { DocRow } from "./ledger-read";
import { hashView, toReturnView, toVat201Input } from "./to-engine";

export const DEFAULT_INPUTS: VatReturnInputs = {
  box2: { kind: "not-entered" }, box6: { kind: "not-entered" },
  box7: { kind: "not-entered" }, adjustments: {},
  refundRequested: false };

/** What a compute stores in `result` (the view's computed part). */
export type ReturnResult = Pick<VatReturn, "completeness" | "boxes" |
  "box12" | "box13" | "box14" | "box15" | "problems" | "warnings" |
  "decision17Mismatches" | "documentCount" | "notComputed">;

export interface Evaluated {
  result: ReturnResult;
  docIds: string[];
  hash: string;
  docs: DocRow[];
}

/** Active documents with a tax date in the period, in a stable order. */
export async function periodDocs(tx: Db, companyId: string,
  period: VatPeriod): Promise<DocRow[]> {
  return tx.query<DocRow>(
    `SELECT * FROM vat_documents WHERE company_id = $1
     AND status = 'active' AND tax_date BETWEEN $2 AND $3
     ORDER BY tax_date, id`, [companyId, period.start, period.end]);
}

/**
 * Works the return out from the period's documents and the inputs.
 * The hash covers every field the computation reads.
 */
export async function evaluate(tx: Db, companyId: string,
  period: VatPeriod, inputs: VatReturnInputs): Promise<Evaluated> {
  const docs = await periodDocs(tx, companyId, period);
  const v = computeVat201(toVat201Input(docs, inputs, period)).value;
  const ids = docs.map((d) => d.id);
  const mismatches = await mismatchedDocuments(tx, companyId, ids);
  const result: ReturnResult = { ...toReturnView(v),
    completeness: v.status, problems: v.problems,
    warnings: v.warnings, notComputed: v.notComputed,
    decision17Mismatches: mismatches, documentCount: docs.length };
  // Decision 17 outcomes feed the checklist, so they are hashed too.
  return { result, docIds: ids, docs, hash: sha256Hex(canonicalJson({
    ...hashView(docs, inputs), mismatches })) };
}

export interface ReturnRow {
  id: string;
  period_start: string;
  period_end: string;
  due_date: string;
  status: VatReturn["status"];
  version: number;
  inputs: VatReturnInputs;
  result: ReturnResult;
  snapshot_hash: string;
  filed_on: string | null;
  fta_reference: string | null;
  marked_by: string | null;
}

export function toVatReturn(r: ReturnRow): VatReturn {
  return { id: r.id, periodStart: r.period_start,
    periodEnd: r.period_end, dueDate: r.due_date, status: r.status,
    version: r.version, inputs: r.inputs, ...r.result,
    snapshotHash: r.snapshot_hash,
    filed: r.filed_on === null ? null : { filedOn: r.filed_on,
      ftaReference: r.fta_reference!, markedBy: r.marked_by! },
    layoutNote: VAT201_LAYOUT_NOTE, note: TAX_NOT_ADVICE };
}

export async function loadReturnRow(tx: Db, companyId: string,
  id: string, lock = false): Promise<ReturnRow> {
  const [r] = await tx.query<ReturnRow>(
    `SELECT * FROM vat_returns WHERE company_id = $1 AND id = $2
     ${lock ? "FOR UPDATE" : ""}`, [companyId, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}
