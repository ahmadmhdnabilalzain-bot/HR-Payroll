import {
  EINVOICE_FIELD_NOTE,
  EINVOICE_PROVIDER_NOTE,
  FINE_EXPOSURE_NOTE,
  TAX_NOT_ADVICE,
} from "./statements";

const STEPS = ["revenue-band-confirmed", "provider-shortlisted",
  "provider-appointed", "endpoints-registered", "test-exchange-done",
  "staff-briefed", "live"];

/** No deadline date or fine figure of the packs appears here. */
const readiness = {
  version: 0, band: "unknown",
  bandBasis: { revenue: null, periodEnd: null },
  appointBy: null, goLive: null, daysToAppointBy: null,
  daysToGoLive: null, provider: null, participantId: null,
  steps: STEPS.map((id) => ({ id, done: false })),
  warnings: ["BAND_UNKNOWN", "NO_TRN_FOR_PARTICIPANT_ID"],
  exposure: {
    appointment: { status: "not-assessed",
      reason: "revenue band unknown" },
    missingDocuments: { status: "not-assessed",
      reason: "revenue band unknown" },
    ftaReporting: { status: "not-assessed",
      reason: "reporting timeline not found" },
  },
  deadlineRules: [], exposureNote: FINE_EXPOSURE_NOTE,
  providerNote: EINVOICE_PROVIDER_NOTE, note: TAX_NOT_ADVICE,
};

const address = { line1: "Office 1, Example Tower", city: "Dubai",
  emirate: "DU", country: "AE" };
const party = (name: string, trn: string) => ({ name, trn,
  tradeLicenceNumber: null, address });
const line = { description: "Consulting", quantity: "2",
  unitPrice: "500.00", net: "1000.00", treatment: "standard",
  vat: "50.00" };

const einvoice = {
  id: "00000000-0000-4000-8000-000000001205", direction: "outbound",
  type: "invoice", number: "INV-2001", issueDate: "2026-11-20",
  transactionDate: "2026-11-20",
  supplier: party("Sample Trading LLC", "100000000000003"),
  buyer: party("Buyer Trading LLC", "100000000000011"), lines: [line],
  totals: { net: "1000.00", vat: "50.00", gross: "1050.00" },
  precedingInvoiceNumber: null, creditReason: null, status: "draft",
  revision: 1, issueBy: null, providerMessageId: null,
  taxDataReported: null, providerErrors: [], vatDocumentId: null,
  matchStatus: null, lineProblems: [], fieldNote: EINVOICE_FIELD_NOTE,
  providerNote: EINVOICE_PROVIDER_NOTE,
};

const suggestion = { vatDocumentId: "00000000-0000-4000-8000-000000001202",
  documentNumber: "SUP-1", counterpartyName: "Supplier LLC",
  net: "100.00", vat: "5.00", taxDate: "2026-11-10", rank: "exact",
  differences: [] };

export const EINV_EXAMPLES: Readonly<Record<string, unknown>> = {
  EInvoice: einvoice,
  EInvoiceList: { items: [einvoice] },
  MatchSuggestion: suggestion,
  MatchSuggestions: { einvoiceId: einvoice.id,
    suggestions: [suggestion] },
  SyncResult: { received: 1, duplicates: 0, unreadable: 0, foreign: 0,
    statusUpdates: 0, problems: [] },
  EinvoicingReadiness: readiness,
  Exposure: readiness.exposure.ftaReporting,
};
