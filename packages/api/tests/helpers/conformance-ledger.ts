import { randomUUID } from "node:crypto";
import {
  FINANCE_DEFAULTS,
  type FinanceGrant,
  type FinanceSettings,
} from "@payroll/contract";
import { BILL_RULE_DEFS, BUILTIN_RULES } from "@payroll/engine";
import { withTenant } from "../../src/db/tenant";
import type { Db } from "../../src/db/db";
import { applyFinanceSettings } from "../../src/ledger/module";
import { monthEndFlow } from "./conformance-month-end";
import { expenseLedgerFlow } from "./conformance-ledger-expense";
import { reportsFlow } from "./conformance-ledger-reports";
import type { Res } from "./test-app";

type Hitter = (id: string, token: string | null, company: string | null,
  params?: Record<string, string>, body?: unknown,
  extra?: { query?: string; headers?: Record<string, string> })
  => Promise<Res>;

const AT = "2026-03-01T08:00:00.000Z";
const SETTINGS: FinanceSettings = { ...FINANCE_DEFAULTS.bank,
  entities: [{ code: "MAIN", name: "Main entity", nameAr: null,
    mode: "sub-ledger", fiscalYearStart: 1, vatTaxYearEnd: null,
    lockPolicy: "strict", glExportTarget: null,
    apportionmentMethod: null, extMap: {} }] };

export interface LedgerWorld {
  entity: string;
}

async function grant(db: Db, c: string, entity: string, user: string,
  actor: string, g: FinanceGrant): Promise<void> {
  await withTenant(db, { companyId: c, userId: actor }, async (tx) => {
    const id = randomUUID();
    await tx.query(
      `INSERT INTO finance_grants (id, company_id, entity_id, user_id,
         grant_name, expires_at, proposed_by, proposed_at)
       VALUES ($1, $2, $3, $4, $5, '2030-01-01T00:00:00Z', $6, $7)`,
      [id, c, entity, user, g, randomUUID(), AT]);
    await tx.query(
      `UPDATE finance_grants SET status = 'active', decided_by = $2,
         decided_at = $3, step_up_checked = true WHERE id = $1`,
      [id, randomUUID(), AT]);
  });
}

/** An entity with its chart and the grants the flow needs (no route). */
export async function ledgerSetup(db: Db, c: string, ownerId: string,
  owner2Id: string): Promise<LedgerWorld> {
  await withTenant(db, { companyId: c, userId: ownerId }, (tx) =>
    applyFinanceSettings(tx, { companyId: c, userId: ownerId, at: AT,
      newId: () => randomUUID() }, SETTINGS));
  const [e] = await withTenant(db, { companyId: c, userId: ownerId },
    (tx) => tx.query<{ id: string }>(
      "SELECT id FROM ledger_entities WHERE company_id = $1", [c]));
  const entity = e!.id;
  for (const g of ["prepare", "post", "close-period", "manage-rules",
    "audit-read", "view-pay-cost", "manage-coa"] as FinanceGrant[]) {
    await grant(db, c, entity, ownerId, ownerId, g);
  }
  for (const g of ["approve", "close-period", "manage-rules"] as
    FinanceGrant[]) await grant(db, c, entity, owner2Id, ownerId, g);
  return { entity };
}

/** One call to every ledger route, after the pay run is approved. */
export async function ledgerFlow(hit: Hitter, w: LedgerWorld, c: string,
  owner: string, owner2: string, runId: string): Promise<void> {
  const q = `?entityId=${w.entity}`;
  await hit("pinPostingWorker", owner, c, {}, {}, { query: q });
  await hit("listPostingRules", owner, c, {}, undefined, { query: q });
  await hit("runPosting", owner, c, {}, undefined, { query: q });
  await hit("listPostingExceptions", owner, c, {}, undefined,
    { query: q });
  const list = await hit("listJournals", owner, c, {}, undefined,
    { query: q });
  await hit("getJournal", owner, c, { id: list.body.items[0].id },
    undefined, { query: q });
  await hit("repostPostingSource", owner, c, {}, { entityId: w.entity,
    sourceType: "pay-run", sourceId: runId });
  await hit("runPosting", owner, c, {}, undefined, { query: q });
  const draft = await hit("createJournalDraft", owner, c, {}, {
    content: { kind: "entry", entityId: w.entity, series: "GJ",
      entryDate: "2026-03-10", sourceType: "manual-adj", sourceId: "adj-1",
      lines: [{ accountCode: "6120", debit: "10.00", credit: "0.00" },
        { accountCode: "2010", debit: "0.00", credit: "10.00" }] } });
  await hit("approveStep", owner2, c, { id: draft.body.approvalId },
    { stepOrder: 1 });
  await hit("postJournalDraft", owner, c, { id: draft.body.id });
  const [rule] = BUILTIN_RULES;
  await hit("proposePostingRule", owner, c, {}, { entityId: w.entity,
    ruleId: "pay-run", event: "pay-run", series: rule!.series,
    effectiveFrom: "2027-01-01", lines: rule!.lines });
  await hit("signOffPostingRule", owner2, c,
    { ruleId: "pay-run", version: "2" }, undefined, { query: q });
  const close = await hit("requestPeriodClose", owner, c, {},
    { entityId: w.entity, period: "2025-12", target: "soft-closed" });
  await hit("approveStep", owner2, c, { id: close.body.approvalId },
    { stepOrder: 1 });
  await hit("listPeriods", owner, c, {}, undefined, { query: q });
  await hit("anchorLedgerHead", owner, c, {}, undefined, { query: q });
  await hit("getLedgerIntegrity", owner, c, {}, undefined, { query: q });
  await payablesFlow(hit, w, c, owner, owner2);
  await reportsFlow(hit, w.entity, c, owner);
  await expenseLedgerFlow(hit, w.entity, c, owner);
  await monthEndFlow(hit, w.entity, c, owner, owner2);
}

const XML = `<Invoice><ID>FLOW-1</ID><IssueDate>2026-11-03</IssueDate>
<AccountingSupplierParty><Party><PartyTaxScheme>
<CompanyID>100555555500003</CompanyID></PartyTaxScheme></Party>
</AccountingSupplierParty><LegalMonetaryTotal>
<TaxExclusiveAmount>20.00</TaxExclusiveAmount>
<TaxInclusiveAmount>21.00</TaxInclusiveAmount></LegalMonetaryTotal>
<TaxTotal><TaxAmount>1.00</TaxAmount></TaxTotal>
<InvoiceLine><ID>1</ID><LineExtensionAmount>20.00</LineExtensionAmount>
<TaxTotal><TaxAmount>1.00</TaxAmount></TaxTotal>
<Item><Name>Flow</Name></Item></InvoiceLine></Invoice>`;

/** One call to every payables route (suppliers, bills, proposals). */
async function payablesFlow(hit: Hitter, w: LedgerWorld, c: string,
  owner: string, owner2: string): Promise<void> {
  const q = `?entityId=${w.entity}`;
  const sup = await hit("createSupplier", owner, c, {}, { entityId:
    w.entity, name: "Flow Supplier", kind: "company",
  trn: "100555555500003" });
  const id = sup.body.id as string;
  await hit("listSuppliers", owner, c, {}, undefined, { query: q });
  const chg = await hit("requestSupplierBankChange", owner, c, { id }, {
    bank: { kind: "ae-iban", iban: "AE070331234567890123456" },
    reason: "Flow" });
  await hit("approveStep", owner2, c, { id: chg.body.approvalId },
    { stepOrder: 1 });
  await hit("recordSupplierVerification", owner, c, { id },
    { outcome: "verified", method: "printout" });
  const body = { supplierId: id, kind: "bill", number: "FLOW-0",
    issueDate: "2026-11-03", supplyDate: null, dueDate: null,
    currency: "AED", exchangeRate: null, lines: [{ description: "Flow",
      quantity: null, unitPrice: null, net: "20.00", vat: "1.00",
      accountCode: "6120", taxCode: "SR", treatment: "standard" }],
    stated: { net: "20.00", vat: "1.00", gross: "21.00" },
    facts: { taxInvoiceHeld: null, paymentMethod: null,
      eInvoiceKept: null }, poReference: null, precedingBillId: null };
  const bill = await hit("createBill", owner, c, {}, { entityId: w.entity,
    ...body });
  const { kind: _k, ...update } = body;
  await hit("updateBill", owner, c, { id: bill.body.id }, update);
  await hit("getBill", owner, c, { id: bill.body.id });
  await hit("listBills", owner, c, {}, undefined, { query: q });
  const sub = await hit("submitBill", owner, c, { id: bill.body.id }, {});
  await hit("approveStep", owner2, c, { id: sub.body.approvalId },
    { stepOrder: 1 });
  // The bill rule goes live by proposal and a second person's sign-off,
  // then the run books the bill, so a proposal can hold it.
  for (const d of BILL_RULE_DEFS) {
    await hit("proposePostingRule", owner, c, {}, { entityId: w.entity,
      ruleId: d.ruleId, event: d.event, series: d.series,
      effectiveFrom: "2026-01-01", lines: d.lines });
    await hit("signOffPostingRule", owner2, c,
      { ruleId: d.ruleId, version: "1" }, undefined, { query: q });
  }
  await hit("runPosting", owner, c, {}, undefined, { query: q });
  const fromXml = await hit("createBillFromXml", owner, c, {},
    { entityId: w.entity, xml: XML });
  await hit("createBillFromReading", owner, c, {}, { entityId: w.entity,
    supplierId: id, reading: { readerId: "demo", readerKind: "demo",
      fileId: null, sha256: "e".repeat(64), fields: {}, lines: [] } });
  await hit("proposePaymentBatch", owner, c, {}, { entityId: w.entity,
    billIds: [bill.body.id] });
  await hit("listPaymentBatches", owner, c, {}, undefined, { query: q });
  await gapsFlow(hit, w, c, owner, fromXml.body.id as string);
}

/** One call to every payables gap route and the readiness switch. */
async function gapsFlow(hit: Hitter, w: LedgerWorld, c: string,
  owner: string, draftBill: string): Promise<void> {
  const q = `?entityId=${w.entity}`;
  const on = `${q}&asOf=2026-11-30`;
  await hit("getPayablesAgeing", owner, c, {}, undefined, { query: on });
  await hit("getSupplierThresholdSettings", owner, c, {}, undefined,
    { query: q });
  await hit("putSupplierThresholdSettings", owner, c, {}, {
    entityId: w.entity, windowMonths: 12, bankLetter: "10000.00",
    highTotal: null, smallInvoice: null });
  await hit("getSupplierThresholdTest", owner, c, {}, undefined,
    { query: on });
  await hit("putBillFieldReview", owner, c, { id: draftBill },
    { fieldKey: "total", outcome: "confirmed" });
  await hit("listBillFieldReviews", owner, c, { id: draftBill });
  await hit("getEinvoiceReadiness", owner, c, {}, undefined, { query: q });
  await hit("putEinvoiceReadiness", owner, c, {}, { entityId: w.entity,
    scope: "in", revenue: null, providerAppointedOn: null });
}
