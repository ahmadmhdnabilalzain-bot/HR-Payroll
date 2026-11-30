/** Fictional PRO share portal examples (no pay, no real person). */
const CASE = "7b1e0f84-0000-4000-8000-000000000f01";
const LINK = "7b1e0f84-0000-4000-8000-000000000f02";
const USER = "7b1e0f84-0000-4000-8000-000000000f03";
const AT = "2026-11-30T08:00:00.000Z";
const TOKEN = "prl_" + "A".repeat(43);

const caseView = { id: CASE, seq: 1, ref: "PRO-0001",
  paperKind: "labour-card", requestType: "Renew a labour card",
  holderName: "Sample Holder", request: "Renew before the end date.",
  neededBy: "2026-12-20", state: "requested", raisedBy: USER,
  raisedAt: AT, payment: null, closedAt: null };

const link = { id: LINK, caseId: CASE, scope: "request",
  status: "active", createdAt: AT, expiresAt: "2026-12-14T08:00:00.000Z",
  revokedAt: null, opened: 0, lastOpenedAt: null };

const quotation = { total: "1250.00", days: 10, reference: null,
  note: "Includes typing and the agent's fee.",
  submittedAt: "2026-12-01T09:00:00.000Z" };

/** One valid example per PRO share portal schema. */
export const PRO_EXAMPLES: Readonly<Record<string, unknown>> = {
  ProCaseCreate: { paperKind: "labour-card",
    requestType: "Renew a labour card", holderName: "Sample Holder",
    request: "Renew before the end date.", neededBy: "2026-12-20",
    linkExpiresInDays: 14 },
  ProLinkCreate: { scope: "invoice", expiresInDays: 14 },
  ProPaymentRecord: { total: "1250.00", paidOn: "2026-12-05",
    method: "transfer" },
  ProQuotationSubmit: { total: "1250.00", days: 10,
    note: "Includes typing and the agent's fee." },
  ProInvoiceSubmit: { number: "INV-2041", total: "1250.00" },
  ProCaseView: caseView,
  ProLinkView: link,
  ProCaseList: { items: [caseView] },
  ProCaseDetail: { case: caseView, links: [link],
    submissions: [{ id: "7b1e0f84-0000-4000-8000-000000000f04",
      kind: "quotation", total: "1250.00", days: 10, reference: null,
      note: "", flags: [], submittedAt: quotation.submittedAt }],
    match: { quotationTotal: "1250.00", invoiceTotal: null,
      paidTotal: null, flags: [] } },
  ProCaseCreated: { case: caseView, link, token: TOKEN },
  ProLinkIssued: { link, token: TOKEN },
  ProPortalCase: { ref: "PRO-0001", paperKind: "labour-card",
    requestType: "Renew a labour card", holderName: "Sample Holder",
    request: "Renew before the end date.", neededBy: "2026-12-20",
    state: "quoted", scope: "request",
    linkExpiresAt: "2026-12-14T08:00:00.000Z", canSubmit: "quotation",
    quotation, invoice: null },
  ProPortalReceipt: { ref: "PRO-0001", kind: "quotation",
    receivedAt: quotation.submittedAt },
};
