import { AppError } from "@/server/core/errors";

/**
 * Bulk approval (Oracle worklist "approve selected", SAP My Inbox mass approval): the approver ticks several waiting
 * requests and approves them together. Each request is still decided on its own, in its own transaction, with every
 * check of a single decision (own document, two levels in a row, segregation of duties, electronic signature, the
 * document's own approval handler); one refusal never stops the others and is reported by name. Pure parts here.
 */

/**
 * Review B2 (accountant): document types that move cash, pay people, change bank or party details, or reopen a closed
 * month are never approved in bulk: they are the first things an auditor samples. Approve them one by one.
 */
export const NEVER_BULK: ReadonlySet<string> = new Set([
  "SUPPLIER_PAYMENT",
  "PAYMENT_REQUEST",
  "PETTY_CASH",
  "TREASURY_MOVEMENT",
  "CASH_POOL_INSTRUCTION",
  "TRAFFIC_PAYMENT",
  "DRIVER_SETTLEMENT",
  "DRIVER_SETTLEMENT_VOID",
  "ADVANCE_REFUND",
  "ADVANCE_REFUND_REVERSAL",
  "NOTE_REFUND",
  "PARTY_CONTRA",
  "PDC_EARLY_CLEARING",
  "CASH_WRITE_OFF",
  // CASHCTRL: cash and bank second-person controls are approved one by one.
  "CUSTOMER_SECURITY_DEPOSIT",
  "CHEQUE_STOP",
  "CHEQUE_RETURN",
  "STATEMENT_VOUCHER",
  "PETTY_CASH_COUNT",
  // LEASEFA A5: asset and lease postings are decided one by one, with the preview and the supporting document.
  "ASSET_POSTING",
  "ASSET_CAPITALISATION",
  "LEASE_POSTING",
  // FRD gaps 23 Nov 2026: a bad-debt write-off with VAT relief changes a tax return; one by one.
  "BAD_DEBT_RELIEF",
  "BAD_DEBT_RECOVERY",
  "PAYROLL_RUN",
  "PENSION_RUN",
  "SALARY_REVISION",
  "SERVICE_SETTLEMENT",
  "LEAVE_ENCASHMENT",
  "EMPLOYEE_LOAN",
  "BANK_CURRENCY_CHANGE",
  "PARTY_IDENTITY_CHANGE",
  "PERIOD_REOPEN",
  "EMERGENCY_ACCESS",
  // HRAPPR: the VAT journal to the FTA account and the void of a reimbursement move tax and cash; one by one.
  "VAT_SETTLEMENT",
  "EXPENSE_PAYMENT_VOID",
  "PROVISION_RUN",
]);

/** Money-moving types: approving one from a notification link needs a fresh password or authenticator confirmation. */
export const STEP_UP_TYPES: ReadonlySet<string> = new Set([...NEVER_BULK, "JOURNAL_VOUCHER", "GROUP_VOUCHER"]);

export type BulkCaps = { maxItem: number; maxTotal: number };

/** The approver's caps: their role's own where the company set them, else the company's. */
export function bulkCaps(company: BulkCaps, roleCaps: Record<string, BulkCaps> | null, roleKey: string): BulkCaps {
  return roleCaps?.[roleKey] ?? company;
}

export type BulkItem = { id: string; docNumber: string; docType: string; amount: number };

const aed = (n: number) => `AED ${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * Splits the ticked requests (read from the database, never the form) into those bulk may approve and those it refuses
 * by name; refuses the whole run when the allowed ones add up to more than the total cap.
 */
export function screenBulk(items: readonly BulkItem[], caps: BulkCaps): { allowed: BulkItem[]; refused: BulkOutcome[] } {
  const allowed: BulkItem[] = [];
  const refused: BulkOutcome[] = [];
  for (const item of items) {
    const reason = NEVER_BULK.has(item.docType)
      ? "This kind of document moves money or changes a control: approve it one by one."
      : item.amount > caps.maxItem
        ? `${aed(item.amount)} is above your bulk limit of ${aed(caps.maxItem)} for one document: approve it on its own.`
        : null;
    if (reason) refused.push({ id: item.id, docNumber: item.docNumber, outcome: "REFUSED", reason });
    else allowed.push(item);
  }
  const total = Math.round(allowed.reduce((sum, i) => sum + i.amount, 0) * 100) / 100;
  if (total > caps.maxTotal)
    throw new AppError(
      `The ticked documents add up to ${aed(total)}, above your bulk limit of ${aed(caps.maxTotal)}. Tick fewer, or approve the large ones on their own.`,
      "RULE",
    );
  return { allowed, refused };
}

export type BulkOutcome = {
  id: string;
  docNumber: string;
  outcome: "APPROVED" | "REFUSED";
  reason?: string;
};

/** The requests to decide: unique, non-blank ids within the company's limit. */
export function bulkSelection(ids: readonly string[], settings: { enabled: boolean; max: number }): string[] {
  if (!settings.enabled)
    throw new AppError("Bulk approval is switched off for this company. Approve the requests one by one.", "RULE");
  const unique = [...new Set(ids.map((id) => id.trim()).filter(Boolean))];
  if (unique.length === 0) throw new AppError("Tick at least one request to approve.", "VALIDATION");
  if (unique.length > settings.max)
    throw new AppError(`Approve at most ${settings.max} requests at once (this company's limit).`, "VALIDATION");
  return unique;
}

/** "Approved 2 of 3. Not approved: JV-9 (reason)". */
export function bulkSummary(outcomes: readonly BulkOutcome[]): string {
  const approved = outcomes.filter((o) => o.outcome === "APPROVED").length;
  const refused = outcomes.filter((o) => o.outcome === "REFUSED");
  const head = `Approved ${approved} of ${outcomes.length}.`;
  if (refused.length === 0) return head;
  return `${head} Not approved: ${refused.map((o) => `${o.docNumber} (${o.reason ?? "refused"})`).join("; ")}`;
}
