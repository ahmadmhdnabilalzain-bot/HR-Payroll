import {
  TAX_NOT_ADVICE,
  VAT201_LAYOUT_NOTE,
  type VatReturn,
  type VatReturnInputs,
} from "@payroll/contract";
import {
  computeVat201,
  vatPeriods,
  type VatPeriod,
} from "@payroll/engine";
import { canonicalJson, sha256Hex } from "../audit/canonical";
import type { Db } from "../db/db";
import { ApiError } from "../http/errors";
import {
  MATCH_DATE_WINDOW_DAYS,
  MATCH_GROSS_TOLERANCE_FILS,
} from "../einvoicing/match";
import { mismatchedDocuments } from "./employee-expense";
import type { DocRow } from "./ledger-read";
import { requireVatProfile, type VatProfile } from "./profile";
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

const DAY_MS = 86_400_000;

const absDiff = (x: bigint, y: bigint) => (x > y ? x - y : y - x);

/** Letters and digits only, one case: "Corner  shop." = "CORNER SHOP". */
const squash = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu,
  "");

/**
 * Same supplier: one TRN when both have one; else, when either has
 * none, the same squashed name and document number (re-review N10).
 */
function sameInvoice(a: DocRow, b: DocRow): boolean {
  if (a.counterparty_trn !== null && b.counterparty_trn !== null) {
    return a.counterparty_trn === b.counterparty_trn;
  }
  return squash(a.counterparty_name) === squash(b.counterparty_name) &&
    squash(a.document_number) === squash(b.document_number);
}

/** Two active purchases that may be one invoice. */
function doubleCount(docs: readonly DocRow[]): boolean {
  const buys = docs.filter((d) => d.direction === "purchase");
  return buys.some((a, i) => buys.slice(i + 1).some((b) =>
    sameInvoice(a, b) &&
    Math.abs(Date.parse(a.tax_date) - Date.parse(b.tax_date)) / DAY_MS <=
      MATCH_DATE_WINDOW_DAYS &&
    absDiff(BigInt(a.net) + BigInt(a.vat), BigInt(b.net) + BigInt(b.vat))
      <= MATCH_GROSS_TOLERANCE_FILS));
}

const LIVE_CLAIM = ["approved", "reimbursed"];

/**
 * The state of the expense claim behind each imported document, read
 * now (never written): withdrawing one changes the hash, so a draft
 * computed before it is stale at mark-filed (re-review N7).
 */
async function claimStates(tx: Db, companyId: string,
  docs: readonly DocRow[]): Promise<Record<string, boolean>> {
  const ids = docs.filter((d) => d.source === "expense-claim")
    .map((d) => d.id);
  if (ids.length === 0) return {};
  const rows = await tx.query<{ id: string; status: string | null }>(
    `SELECT d.id, c.status FROM vat_documents d
     LEFT JOIN expense_claims c ON c.company_id = d.company_id
       AND c.id::text = split_part(d.source_ref, ':', 1)
     WHERE d.company_id = $1 AND d.id = ANY($2::uuid[]) ORDER BY d.id`,
    [companyId, ids]);
  // Live or not only: a reimbursement after an approval changes
  // nothing the return reads.
  return Object.fromEntries(rows.map((r) =>
    [r.id, r.status !== null && LIVE_CLAIM.includes(r.status)]));
}

/** Product warnings beside the engine's (never a decision). */
function apiWarnings(docs: readonly DocRow[],
  claims: Record<string, boolean>): ReturnResult["warnings"] {
  const w = (code: string) => ({ code, box: "9", periodStart: null });
  const gone = docs.some((d) => d.findings.some((f) =>
    f.code === "SOURCE_NO_LONGER_APPROVED")) ||
    Object.values(claims).some((live) => !live);
  return [...(doubleCount(docs) ? [w("POSSIBLE_DOUBLE_COUNT")] : []),
    ...(gone ? [w("SOURCE_NO_LONGER_APPROVED")] : [])];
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
  const claims = await claimStates(tx, companyId, docs);
  const result: ReturnResult = { ...toReturnView(v),
    completeness: v.status, problems: v.problems,
    warnings: [...v.warnings, ...apiWarnings(docs, claims)],
    notComputed: v.notComputed,
    decision17Mismatches: mismatches, documentCount: docs.length };
  // Decision 17 outcomes feed the checklist, and claim states the
  // warnings, so both are hashed too.
  return { result, docIds: ids, docs, hash: sha256Hex(canonicalJson({
    ...hashView(docs, inputs), mismatches, claims })) };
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
  document_ids: string[];
  trn: string;
  legal_name: string;
  filed_on: string | null;
  fta_reference: string | null;
  marked_by: string | null;
}

export function toVatReturn(r: ReturnRow, stale = false): VatReturn {
  return { id: r.id, periodStart: r.period_start,
    periodEnd: r.period_end, dueDate: r.due_date, status: r.status,
    version: r.version, inputs: r.inputs, ...r.result,
    snapshotHash: r.snapshot_hash, stale,
    filed: r.filed_on === null ? null : { filedOn: r.filed_on,
      ftaReference: r.fta_reference!, markedBy: r.marked_by! },
    layoutNote: VAT201_LAYOUT_NOTE, note: TAX_NOT_ADVICE };
}

/** The stored period is still exactly a period of the calendar. */
function inCalendar(profile: VatProfile, r: ReturnRow): boolean {
  const [p] = vatPeriods(profile.firstPeriodStart, profile.periodMonths,
    r.period_start, r.period_start);
  return p !== undefined && p.start === r.period_start &&
    p.end === r.period_end;
}

/**
 * A draft is stale when its period left the calendar or its documents
 * no longer hash as computed (re-review N8); a filed return never is,
 * and is read without the profile (its calendar may be incomplete).
 */
export async function isStale(tx: Db, companyId: string,
  r: ReturnRow): Promise<boolean> {
  if (r.status === "marked-filed") return false;
  const profile = await requireVatProfile(tx, companyId);
  if (!inCalendar(profile, r)) return true;
  const now = await evaluate(tx, companyId, { start: r.period_start,
    end: r.period_end }, r.inputs);
  return now.hash !== r.snapshot_hash;
}

export async function loadReturnRow(tx: Db, companyId: string,
  id: string, lock = false): Promise<ReturnRow> {
  const [r] = await tx.query<ReturnRow>(
    `SELECT * FROM vat_returns WHERE company_id = $1 AND id = $2
     ${lock ? "FOR UPDATE" : ""}`, [companyId, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}
