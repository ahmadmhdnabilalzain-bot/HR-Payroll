import {
  BankChangeCreate,
  BankChangeView,
  BillCreate,
  BillFromReading,
  BillFromXml,
  BillList,
  BillSubmit,
  BillUpdate,
  BillView,
  PaymentBatchCreate,
  PaymentBatchList,
  PaymentBatchView,
  SupplierCreate,
  SupplierList,
  SupplierView,
  VerificationCreate,
  VerificationView,
} from "./ledger-payables";
import {
  AgeingQuery,
  EinvoiceReadinessSet,
  EinvoiceReadinessView,
  FieldReviewList,
  FieldReviewSet,
  PayablesAgeingView,
  ThresholdSettingsSet,
  ThresholdSettingsView,
  ThresholdTestQuery,
  ThresholdTestView,
} from "./ledger-payables-gaps";
import { EntityQuery } from "./ledger-posting";
import { IdParams } from "./primitives";
import { ALL_ROLES, ten, type RouteDef } from "./route-def";

const one = { params: IdParams };

/**
 * Finance slice B: suppliers, bills, payment proposals. Every role may
 * call; a finance grant on the entity decides (`prepare` to write, any
 * grant to read). Signing off goes through the approval spine
 * (`/v1/approvals/{id}/approve`); booking is the posting run.
 */
export const PAYABLES_ROUTES: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "listSuppliers", method: "GET",
    path: "/v1/payables/suppliers", query: EntityQuery,
    response: SupplierList }),
  ten(ALL_ROLES, { id: "createSupplier", method: "POST",
    path: "/v1/payables/suppliers", body: SupplierCreate,
    response: SupplierView, status: 201 }),
  ten(ALL_ROLES, { id: "requestSupplierBankChange", method: "POST",
    path: "/v1/payables/suppliers/{id}/bank-changes", ...one,
    body: BankChangeCreate, response: BankChangeView, status: 201 }),
  ten(ALL_ROLES, { id: "recordSupplierVerification", method: "POST",
    path: "/v1/payables/suppliers/{id}/verifications", ...one,
    body: VerificationCreate, response: VerificationView, status: 201 }),
  ten(ALL_ROLES, { id: "listBills", method: "GET",
    path: "/v1/payables/bills", query: EntityQuery, response: BillList }),
  ten(ALL_ROLES, { id: "getBill", method: "GET",
    path: "/v1/payables/bills/{id}", ...one, response: BillView }),
  ten(ALL_ROLES, { id: "createBill", method: "POST",
    path: "/v1/payables/bills", body: BillCreate, response: BillView,
    status: 201 }),
  ten(ALL_ROLES, { id: "createBillFromReading", method: "POST",
    path: "/v1/payables/bills/from-reading", body: BillFromReading,
    response: BillView, status: 201 }),
  ten(ALL_ROLES, { id: "createBillFromXml", method: "POST",
    path: "/v1/payables/bills/from-xml", body: BillFromXml,
    response: BillView, status: 201, bodyLimit: 1_300_000 }),
  ten(ALL_ROLES, { id: "updateBill", method: "PUT",
    path: "/v1/payables/bills/{id}", ...one, body: BillUpdate,
    response: BillView }),
  ten(ALL_ROLES, { id: "submitBill", method: "POST",
    path: "/v1/payables/bills/{id}/submit", ...one, body: BillSubmit,
    response: BillView }),
  ten(ALL_ROLES, { id: "listPaymentBatches", method: "GET",
    path: "/v1/payables/payment-batches", query: EntityQuery,
    response: PaymentBatchList }),
  ten(ALL_ROLES, { id: "proposePaymentBatch", method: "POST",
    path: "/v1/payables/payment-batches", body: PaymentBatchCreate,
    response: PaymentBatchView, status: 201 }),

  // Gaps (24aa cuts): ageing, the supplier threshold test, field
  // reviews, and the e-invoicing readiness switch (slice F storage).
  ten(ALL_ROLES, { id: "getPayablesAgeing", method: "GET",
    path: "/v1/payables/ageing", query: AgeingQuery,
    response: PayablesAgeingView }),
  ten(ALL_ROLES, { id: "getSupplierThresholdSettings", method: "GET",
    path: "/v1/payables/threshold-settings", query: EntityQuery,
    response: ThresholdSettingsView }),
  ten(ALL_ROLES, { id: "putSupplierThresholdSettings", method: "PUT",
    path: "/v1/payables/threshold-settings", body: ThresholdSettingsSet,
    response: ThresholdSettingsView }),
  ten(ALL_ROLES, { id: "getSupplierThresholdTest", method: "GET",
    path: "/v1/payables/supplier-threshold-test",
    query: ThresholdTestQuery, response: ThresholdTestView }),
  ten(ALL_ROLES, { id: "listBillFieldReviews", method: "GET",
    path: "/v1/payables/bills/{id}/reviews", ...one,
    response: FieldReviewList }),
  ten(ALL_ROLES, { id: "putBillFieldReview", method: "PUT",
    path: "/v1/payables/bills/{id}/reviews", ...one,
    body: FieldReviewSet, response: FieldReviewList }),
  ten(ALL_ROLES, { id: "getEinvoiceReadiness", method: "GET",
    path: "/v1/einvoicing/readiness", query: EntityQuery,
    response: EinvoiceReadinessView }),
  ten(ALL_ROLES, { id: "putEinvoiceReadiness", method: "PUT",
    path: "/v1/einvoicing/readiness", body: EinvoiceReadinessSet,
    response: EinvoiceReadinessView }),
];
