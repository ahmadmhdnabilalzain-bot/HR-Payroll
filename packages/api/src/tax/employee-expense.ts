import {
  DEC17_NOTE,
  type EmployeeExpenseAssessmentPut,
  type EmployeeExpenseAssessmentView,
} from "@payroll/contract";
import {
  assessEmployeeExpense,
  EMPLOYEE_EXPENSE_CASES,
  EngineError,
  fils,
  sourceOf,
  type EmployeeExpenseAssessment,
} from "@payroll/engine";
import type { Db } from "../db/db";
import { toMoney } from "../db/money";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { auditOf, vatAudit } from "./audit";
import { loadDocRow, type DocRow } from "./ledger-read";
import { assertPeriodOpen } from "./periods-lock";
import { requireVatProfile } from "./profile";

/** The six cases with their conditions and source notes. */
export function catalogue() {
  return { note: DEC17_NOTE, cases: EMPLOYEE_EXPENSE_CASES.map((d) => ({
    case: d.case, needsDocumentedPolicy: d.needsDocumentedPolicy,
    sourceNote: sourceOf(d.sourceId).note,
    conditions: d.conditions.map((x) => ({ id: x.id, text: x.text,
      policy: x.policy, computed: x.computed })) })) };
}

interface AssessmentRow {
  document_id: string;
  policy_reference: string | null;
  result: EmployeeExpenseAssessment;
  assessed_by: string;
  assessed_at: string;
}

function view(r: AssessmentRow, doc: DocRow): EmployeeExpenseAssessmentView {
  const res = r.result;
  const claimed = doc.claimed_vat === null ? null : BigInt(doc.claimed_vat);
  return { documentId: r.document_id, case: res.case,
    outcome: res.outcome, met: res.met, unmet: res.unmet,
    unknown: res.unknown, policyConditions: res.policyConditions,
    policyReference: r.policy_reference, packVersion: res.packVersion,
    reason: res.reason,
    claimedVat: claimed === null ? null : toMoney(fils(claimed)),
    mismatch: res.outcome === "condition-not-met" && claimed !== null &&
      claimed > 0n,
    assessedBy: r.assessed_by, assessedAt: r.assessed_at,
    note: DEC17_NOTE };
}

async function loadRow(tx: Db, companyId: string, id: string) {
  const [r] = await tx.query<AssessmentRow>(
    `SELECT * FROM employee_expense_vat WHERE company_id = $1
     AND document_id = $2`, [companyId, id]);
  return r ?? null;
}

/** 404 when the document or its assessment does not exist. */
export async function getAssessment(ctx: ReqCtx<unknown, unknown,
  { id: string }>): Promise<EmployeeExpenseAssessmentView> {
  const c = ctx.tenant!.companyId;
  const doc = await loadDocRow(ctx.tx, c, ctx.params.id);
  const r = await loadRow(ctx.tx, c, doc.id);
  if (r === null) throw new ApiError("NOT_FOUND");
  return view(r, doc);
}

function policyMissing(b: EmployeeExpenseAssessmentPut): string[] {
  if (b.policyReference !== undefined) return [];
  const def = EMPLOYEE_EXPENSE_CASES.find((d) => d.case === b.case);
  return (def?.conditions ?? []).filter((x) => x.policy &&
    b.attestations[x.id] === true).map((x) => x.id);
}

function assess(b: EmployeeExpenseAssessmentPut, expenseDate: string) {
  try {
    return assessEmployeeExpense({ case: b.case, expenseDate,
      attestations: b.attestations,
      ...(b.stayDays === undefined ? {} : { stayDays: b.stayDays }) })
      .value;
  } catch (e) {
    if (e instanceof EngineError && e.code === "UNKNOWN_CONDITION") {
      throw new ApiError("UNKNOWN_CONDITION", undefined,
        { fields: ["body.attestations"] });
    }
    throw e;
  }
}

const UPSERT = `INSERT INTO employee_expense_vat (company_id, document_id,
    case_code, attestations, stay_days, policy_reference, expense_date,
    outcome, result, assessed_by, assessed_at)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
  ON CONFLICT (document_id) DO UPDATE SET case_code = $3,
    attestations = $4, stay_days = $5, policy_reference = $6,
    expense_date = $7, outcome = $8, result = $9, assessed_by = $10,
    assessed_at = $11`;

/**
 * Stores the company's attestations and the engine result for an
 * active purchase; never writes the document's claimed VAT.
 */
export async function putAssessment(ctx: ReqCtx<
  EmployeeExpenseAssessmentPut, unknown, { id: string }>)
  : Promise<EmployeeExpenseAssessmentView> {
  const c = ctx.tenant!.companyId;
  const b = ctx.body;
  const found = await loadDocRow(ctx.tx, c, ctx.params.id);
  // Like every VAT write: the profile lock, then the period lock.
  await requireVatProfile(ctx.tx, c, true);
  const doc = await loadDocRow(ctx.tx, c, found.id, true);
  await assertPeriodOpen(ctx.tx, c, doc.tax_date);
  if (doc.direction !== "purchase" || doc.status !== "active") {
    throw new ApiError("ASSESSMENT_NOT_PURCHASE");
  }
  const result = assess(b, b.expenseDate ?? doc.tax_date);
  const missing = policyMissing(b);
  if (missing.length > 0) {
    throw new ApiError("POLICY_REFERENCE_REQUIRED", undefined,
      { conditions: missing });
  }
  await ctx.tx.query(UPSERT, [c, doc.id, b.case,
    JSON.stringify(b.attestations), b.stayDays ?? null,
    b.policyReference ?? null, b.expenseDate ?? doc.tax_date,
    result.outcome, JSON.stringify(result), ctx.user!.id,
    ctx.deps.now().toISOString()]);
  await vatAudit(ctx.tx, auditOf(ctx, "vat.assessment.updated",
    "vat-document", doc.id, { vatDocumentId: doc.id,
      outcome: result.outcome }));
  return view((await loadRow(ctx.tx, c, doc.id))!, doc);
}

/** Documents whose assessment says not met while VAT is claimed. */
export async function mismatchedDocuments(tx: Db, companyId: string,
  ids: readonly string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  const rows = await tx.query<{ document_id: string }>(
    `SELECT a.document_id FROM employee_expense_vat a
     JOIN vat_documents d ON d.company_id = a.company_id
       AND d.id = a.document_id
     WHERE a.company_id = $1 AND a.document_id = ANY($2::uuid[])
       AND a.outcome = 'condition-not-met' AND d.claimed_vat > 0
     ORDER BY a.document_id`, [companyId, [...ids]]);
  return rows.map((r) => r.document_id);
}
