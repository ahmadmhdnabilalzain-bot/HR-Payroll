/**
 * FRESH DATABASE PREFERRED (the lease run part runs and reverses DWL's October 2026 lease run; on a database where a later
 * DWL lease event exists the reversal is refused by design, and the test then checks that refusal instead).
 *
 * LEASEFA (posting matrix review, Assets / Intercompany): docs/audit/decisions/LEASEFA.md.
 * Company DWL. Expected (worked out before running):
 *  A1/A2 Lease L1 (yard, lessor a supplier, standard rated SR 5%), 10,000 a month in advance from 1 Nov 2026 to 31 Oct
 *        2027 at 6%. Instalment 1 raised with the lessor's tax invoice: request 10,500. Paid: Dr 2330 10,000 (tagged with
 *        the lessor) / Dr 1400 500 / Cr bank 10,500; VAT 201 box 9 of November: taxable 10,000, VAT 500.
 *        Lease L2 (vehicles, standard rated) 4,000 a month: instalment 1 raised without the invoice: request 4,200, paid
 *        Dr 2330 4,000 / Dr 1405 200 / Cr bank 4,200, an EXCEPTION evidence row of 200, nothing in box 9 at payment;
 *        the invoice recorded on 24 Nov by someone else: Dr 1400 200 / Cr 1405 200, box 9 taxable 4,000 VAT 200.
 *        Lease L3 short-term (exempt from IFRS 16), exempt residential: 2,000 charged to rent expense, no VAT.
 *        A lease with no supplier is refused; a yard lease marked exempt is refused.
 *  A5    Recognition of L1 waits for a second person: the preparer cannot approve; without the contract attached the
 *        approval is refused; with it, the approver posts and the entry equals the preview.
 *  A3    A disposal to a group customer is refused.  A4  A capitalisation crediting the receivables or input VAT
 *        account is refused.  A6  A year-end review keeps or changes an asset's life.
 *  A12   Lease run October (L0, 5,000 a month from 1 Oct 2026): reversed (liability and ROU back), run again.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { db, transaction } from "@/server/db";
import type { Actor } from "@/server/core/actor";
import { createLease, setLeaseLessorAndVat, type LeaseInput } from "@/server/leases/leases";
import { commenceLease } from "@/server/leases/commence";
import { raiseInstalmentRequests, raiseInstalmentRequestsReport } from "@/server/leases/payments";
import { requestGeneralVoid } from "@/server/finance/cash/general-request-void";
import { runLeases, reverseLeaseRun } from "@/server/leases/run";
import { terminateLease } from "@/server/leases/changes";
import { requestPosting } from "@/server/assets/posting-requests";
import { decideRequest } from "@/server/approvals/decide";
import { payGeneralRequest } from "@/server/finance/cash/general-request-pay";
import { recordTaxInvoiceForClaim } from "@/server/finance/cash/vat-evidence";
import { findRoleAccount } from "@/server/finance/account-roles/resolve";
import { expenseVatEntries } from "@/server/finance/fta/vat-expense-entries";
import { leaseInstalmentVatEntries } from "@/server/finance/fta/vat-lease-entries";
import { taxCodesOf, type LoaderContext } from "@/server/finance/fta/vat-entry-base";
import { createAssetReceipt } from "@/server/assets/receipts";
import { requestAssetDisposal } from "@/server/assets/movements";
import { lifeReviewsMissing, recordLifeReview } from "@/server/assets/life-review";
import { runLedgerChecks } from "@/server/finance/ledger-check";
import { companyByCode, userActor } from "./e2e-helpers";

const tag = Date.now().toString(36).slice(-5).toUpperCase();
const NOV1 = new Date(Date.UTC(2026, 10, 1));
const OCT1 = new Date(Date.UTC(2026, 9, 1));
let companyId = "";
let preparer: Actor; // accountant
let approver: Actor; // finance manager
let payer: Actor; // admin
let bankId = "";
let supplierId = "";
let srId = "";
let exResId = "";
let rentId = "";

const base = (over: Partial<LeaseInput>): LeaseInput => ({
  name: `LEASEFA ${tag}`,
  assetClass: "YARD",
  supplierId,
  lessorName: "",
  hireInId: null,
  location: null,
  contractReference: `C-${tag}`,
  commencementDate: NOV1,
  endDate: new Date(Date.UTC(2027, 9, 31)),
  frequencyMonths: 1,
  paymentAmount: 10_000,
  timing: "ADVANCE",
  annualRatePct: 6,
  initialDirectCosts: 0,
  incentivesReceived: 0,
  clearingAccountId: null,
  exemption: "NONE",
  underlyingValue: null,
  costCenterId: null,
  notes: null,
  vatTreatment: "STANDARD",
  taxCodeId: srId,
  vatReason: null,
  ...over,
});

async function approvalOf(docId: string) {
  return db.approvalRequest.findFirstOrThrow({ where: { companyId, docId, status: "PENDING" } });
}

async function linesOf(entryId: string) {
  const lines = await db.journalLine.findMany({ where: { entryId }, include: { account: { select: { code: true, systemKey: true } } } });
  const by = (pick: (l: (typeof lines)[number]) => boolean) => lines.filter(pick).reduce((t, l) => t + Number(l.debit) - Number(l.credit), 0);
  return { lines, by };
}

async function addContract(requestId: string) {
  await db.attachment.create({
    data: { companyId, entityType: "AssetPostingRequest", entityId: requestId, fileName: "lease.pdf", contentType: "application/pdf", sizeBytes: 4, sha256: "x".repeat(64), data: Buffer.from("test"), uploadedByName: preparer.userName },
  });
}

/** Commences a lease through the posting request: preparer asks, approver approves (contract attached). */
async function commenceApproved(leaseId: string) {
  const { request } = await requestPosting(preparer, { kind: "LEASE_COMMENCE", targetId: leaseId, label: `lease ${leaseId}`, payload: {}, memo: "Lease contract signed, rate from the bank's offer" });
  await addContract(request.id);
  await decideRequest(approver, (await approvalOf(request.id)).id, true, null);
  return request;
}

/** Raises, approves (finance manager) and pays (admin) the instalments of a lease due by the date. */
async function raiseAndPay(leaseId: string, upTo: Date, invoice: Parameters<typeof raiseInstalmentRequests>[1]["invoice"]) {
  const numbers = await raiseInstalmentRequests(preparer, { upTo, bankAccountId: bankId, method: "BANK_TRANSFER", leaseId, invoice });
  const requests = await db.generalPaymentRequest.findMany({ where: { companyId, number: { in: numbers } } });
  for (const r of requests) {
    await decideRequest(approver, (await approvalOf(r.id)).id, true, null);
    await payGeneralRequest(payer, r.id, { date: new Date(Date.UTC(2026, 10, 24)) });
  }
  return db.generalPaymentRequest.findMany({ where: { companyId, number: { in: numbers } } });
}

async function ctx(): Promise<LoaderContext> {
  return { companyId, range: { from: NOV1, to: new Date(Date.UTC(2026, 10, 30)) }, codes: await taxCodesOf(companyId), recoveryPct: 100, emirateBox: "1b" };
}

beforeAll(async () => {
  companyId = (await companyByCode("DWL")).id;
  preparer = await userActor(companyId, "accountant");
  approver = await userActor(companyId, "finance-manager");
  payer = await userActor(companyId, "admin");
  bankId = (await db.bankAccount.findFirstOrThrow({ where: { companyId, kind: "BANK", currency: "AED", isActive: true }, orderBy: { name: "asc" } })).id;
  const supplier = await db.supplier.create({ data: { companyId, code: `LSR${tag}`, name: `Lessor ${tag} LLC`, trn: "100398471200003" } });
  supplierId = supplier.id;
  srId = (await db.taxCode.findFirstOrThrow({ where: { companyId, code: "SR" } })).id;
  exResId = (await db.taxCode.findFirstOrThrow({ where: { companyId, code: "EX-RES" } })).id;
  rentId = (await db.account.findFirstOrThrow({ where: { companyId, type: "EXPENSE", systemKey: null, isPostable: true, isActive: true }, orderBy: { code: "asc" } })).id;
});

describe("LEASEFA A12: the lease run is reversed and run again", () => {
  it("puts the leases back and runs the month again", async () => {
    const already = await db.leaseRun.findFirst({ where: { companyId, year: 2026, month: 10 } });
    if (!already) {
      const lease = await createLease(preparer, base({ name: `L0 yard ${tag}`, paymentAmount: 5_000, commencementDate: OCT1, contractReference: `O-${tag}` }));
      await expect(createLease(preparer, base({ supplierId: null }))).rejects.toThrow();
      // Recognised directly (a lease starting in October must come before any run): the direct service is the seed path.
      await commenceLease(approver, lease.id);
    }
    if (!already) await runLeases(approver, 2026, 10);
    const run = await db.leaseRun.findFirstOrThrow({ where: { companyId, year: 2026, month: 10 }, include: { lines: true } });
    const later = await db.leaseEvent.count({ where: { companyId, date: { gt: new Date(Date.UTC(2026, 9, 31)) } } });
    if (later > 0) {
      await expect(reverseLeaseRun(approver, run.id, "Run posted with the wrong rate")).rejects.toThrow(/after this month/);
      return;
    }
    const leaseId = run.lines[0].leaseId;
    const before = await db.lease.findUniqueOrThrow({ where: { id: leaseId } });
    await reverseLeaseRun(approver, run.id, "Run posted with the wrong rate");
    const back = await db.lease.findUniqueOrThrow({ where: { id: leaseId } });
    expect(Number(back.rouAccumulated)).toBeCloseTo(Number(before.rouAccumulated) - Number(run.lines[0].depreciation), 2);
    expect(back.depChargedMonths).toBe(before.depChargedMonths - 1);
    const again = await runLeases(approver, 2026, 10);
    expect(again.depreciation).toBeCloseTo(Number(run.depreciation), 2);
    // A12: the lease ends on 1 Nov with a contractual penalty of 3,000: it stays in 2330 and is paid as its last
    // instalment with the lessor's VAT: Dr 2330 3,000 / Dr 1400 150 / Cr bank 3,150.
    const lease = await db.lease.findUniqueOrThrow({ where: { id: leaseId } });
    if (lease.supplierId !== supplierId) return;
    await terminateLease(approver, leaseId, { effectiveDate: NOV1, reason: "Yard handed back early under clause 9", penalty: 3_000 });
    const ended = await db.leaseEvent.findFirstOrThrow({ where: { leaseId, kind: "TERMINATION" } });
    expect(Number(ended.liabilityAfter)).toBe(3_000);
    await raiseAndPay(leaseId, OCT1, null); // October's rent, its VAT held for the invoice
    const [paid] = await raiseAndPay(leaseId, NOV1, { supplierTrn: "100398471200003", invoiceNumber: `PEN-${tag}`, invoiceDate: NOV1, fullTaxInvoice: false });
    expect(Number(paid.amount)).toBe(3_150);
    const liability = await findRoleAccount(db, companyId, "LEASE_LIABILITY");
    const { by } = await linesOf(paid.journalEntryId!);
    expect(by((l) => l.accountId === liability!.id)).toBe(3_000);
    expect(by((l) => l.account.systemKey === "VAT_INPUT")).toBe(150);
  });
});

describe("LEASEFA A2: the lessor is a supplier; A1: the VAT choice is checked", () => {
  it("refuses a lease without a supplier, and a yard lease marked exempt", async () => {
    await expect(createLease(preparer, base({ supplierId: null }))).rejects.toThrow(/Choose the lessor from the suppliers/);
    await expect(createLease(preparer, base({ vatTreatment: "EXEMPT", taxCodeId: exResId, vatReason: "Residential contract, not true" }))).rejects.toThrow(/Only a residential lease/);
    await expect(createLease(preparer, base({ vatTreatment: null, taxCodeId: null }))).rejects.toThrow(/Choose the VAT/);
  });
});

describe("LEASEFA A5 + A1: recognition on approval, instalment with the lessor's tax invoice", () => {
  it("recognition waits for a second person and the contract; the posting equals the preview", async () => {
    const lease = await createLease(preparer, base({ name: `L1 yard ${tag}` }));
    expect(lease.lessorName).toBe(`Lessor ${tag} LLC`);
    const { request, posted } = await requestPosting(preparer, { kind: "LEASE_COMMENCE", targetId: lease.id, label: `L1 ${tag}`, payload: {}, memo: "Lease contract signed, rate from the bank's offer" });
    expect(posted).toBe(false);
    expect((await db.lease.findUniqueOrThrow({ where: { id: lease.id } })).status).toBe("DRAFT");
    const preview = request.preview as unknown as { totalDebit: number };
    expect(preview.totalDebit).toBeGreaterThan(110_000);
    const approval = await approvalOf(request.id);
    await expect(decideRequest(preparer, approval.id, true, null)).rejects.toThrow();
    await expect(decideRequest(approver, approval.id, true, null)).rejects.toThrow(/no supporting document/);
    await addContract(request.id);
    await decideRequest(approver, (await approvalOf(request.id)).id, true, null);
    const after = await db.lease.findUniqueOrThrow({ where: { id: lease.id } });
    expect(after.status).toBe("ACTIVE");
    expect(Number(after.rouCost)).toBeCloseTo(preview.totalDebit, 2);
    const saved = await db.assetPostingRequest.findUniqueOrThrow({ where: { id: request.id } });
    expect(saved.status).toBe("APPROVED");
    expect(saved.decidedByName).toBe(approver.userName);
    // A2: the liability line carries the lessor.
    const event = await db.leaseEvent.findFirstOrThrow({ where: { leaseId: lease.id, kind: "COMMENCEMENT" } });
    const liability = await findRoleAccount(db, companyId, "LEASE_LIABILITY");
    const line = await db.journalLine.findFirstOrThrow({ where: { entryId: event.journalEntryId!, accountId: liability!.id } });
    expect(line.supplierId).toBe(supplierId);

    // A1: instalment 1 with the lessor's tax invoice.
    const [paid] = await raiseAndPay(lease.id, NOV1, { supplierTrn: "100398471200003", invoiceNumber: `INV-${tag}-1`, invoiceDate: NOV1, fullTaxInvoice: true });
    expect(Number(paid.amount)).toBe(10_500);
    const { lines, by } = await linesOf(paid.journalEntryId!);
    expect(by((l) => l.accountId === liability!.id)).toBe(10_000);
    expect(lines.find((l) => l.accountId === liability!.id)?.supplierId).toBe(supplierId);
    expect(by((l) => l.account.systemKey === "VAT_INPUT")).toBe(500);
    expect(by((l) => l.credit.greaterThan(0) && l.account.systemKey !== "VAT_INPUT")).toBe(-10_500);
    const box9 = (await expenseVatEntries(await ctx())).filter((e) => e.ledgerKey === `GeneralPaymentRequest:${paid.id}`);
    expect(box9.map((e) => [e.box, e.taxable.toFixed(2), e.vat.toFixed(2)])).toEqual([["9", "10000.00", "500.00"]]);
  });
});

describe("LEASEFA A1: an instalment paid before the lessor's invoice holds the VAT in 1405", () => {
  it("holds 200, not in box 9, and releases it on the invoice", async () => {
    const lease = await createLease(preparer, base({ name: `L2 vehicles ${tag}`, assetClass: "VEHICLE", paymentAmount: 4_000, contractReference: `V-${tag}` }));
    await commenceApproved(lease.id);
    const [paid] = await raiseAndPay(lease.id, NOV1, null);
    expect(Number(paid.amount)).toBe(4_200);
    const awaiting = await findRoleAccount(db, companyId, "VAT_AWAITING_INVOICE");
    const { by } = await linesOf(paid.journalEntryId!);
    expect(by((l) => l.accountId === awaiting!.id)).toBe(200);
    expect(by((l) => l.account.systemKey === "VAT_INPUT")).toBe(0);
    const held = await db.vatClaimEvidence.findUniqueOrThrow({ where: { journalEntryId: paid.journalEntryId! } });
    expect([held.kind, held.sourceType, Number(held.vatAmount), Number(held.taxableAmount)]).toEqual(["EXCEPTION", "LeaseInstalment", 200, 4000]);
    expect((await leaseInstalmentVatEntries(await ctx())).filter((e) => e.id === held.sourceId)).toEqual([]);
    expect((await expenseVatEntries(await ctx())).filter((e) => e.ledgerKey === `GeneralPaymentRequest:${paid.id}`)).toEqual([]);
    // The payer cannot release what they posted; the finance manager (no part in the payment) can.
    await expect(
      transaction((tx) => recordTaxInvoiceForClaim(tx, payer, { journalEntryId: paid.journalEntryId!, evidence: { kind: "TAX_INVOICE", supplierTrn: "100398471200003", invoiceNumber: `INV-${tag}-V1`, invoiceDate: NOV1, taxableAmount: 4000, vatAmount: 200 }, receivedOn: new Date(Date.UTC(2026, 10, 24)) })),
    ).rejects.toThrow();
    const done = await transaction((tx) =>
      recordTaxInvoiceForClaim(tx, approver, { journalEntryId: paid.journalEntryId!, evidence: { kind: "TAX_INVOICE", supplierTrn: "100398471200003", invoiceNumber: `INV-${tag}-V1`, invoiceDate: NOV1, taxableAmount: 4000, vatAmount: 200 }, receivedOn: new Date(Date.UTC(2026, 10, 24)) }),
    );
    const release = await linesOf(done.clearingEntryId!);
    expect(release.by((l) => l.account.systemKey === "VAT_INPUT")).toBe(200);
    expect(release.by((l) => l.accountId === awaiting!.id)).toBe(-200);
    const box9 = (await leaseInstalmentVatEntries(await ctx())).filter((e) => e.id === held.sourceId);
    expect(box9.map((e) => [e.box, e.taxable.toFixed(2), e.vat.toFixed(2), e.partyTrn])).toEqual([["9", "4000.00", "200.00", "100398471200003"]]);

    // B1: the paid request is voided (asked by the payer, approved by the finance manager): the payment and the release
    // are both reversed: 1400 = 0, 1405 = 0, box 9 nets to nil.
    const voidReq = await requestGeneralVoid(payer, paid.id, "Paid to the wrong account; to be paid again");
    await decideRequest(approver, (await approvalOf(voidReq.id)).id, true, null);
    const entryIds = (await db.journalEntry.findMany({
      where: { companyId, OR: [{ sourceType: "GeneralPaymentRequest", sourceId: paid.id }, { sourceType: "LeaseInstalment", sourceId: held.sourceId }] },
      select: { id: true },
    })).map((e) => e.id);
    const net = async (accountId: string) =>
      (await db.journalLine.findMany({ where: { entryId: { in: entryIds }, accountId } })).reduce((t, l) => t + Number(l.debit) - Number(l.credit), 0);
    const inputVat = await db.account.findFirstOrThrow({ where: { companyId, systemKey: "VAT_INPUT" } });
    expect(await net(inputVat.id)).toBe(0);
    expect(await net(awaiting!.id)).toBe(0);
    const box9After = (await leaseInstalmentVatEntries(await ctx())).filter((e) => e.id === held.sourceId);
    expect(box9After.reduce((t, e) => t + Number(e.vat), 0)).toBe(0);
    // Raised again with the same invoice (freed by the void): 200 claimed once, at the new payment.
    const [again] = await raiseAndPay(lease.id, NOV1, { supplierTrn: "100398471200003", invoiceNumber: `INV-${tag}-V1`, invoiceDate: NOV1, fullTaxInvoice: false });
    expect(Number(again.amount)).toBe(4_200);
    expect((await linesOf(again.journalEntryId!)).by((l) => l.account.systemKey === "VAT_INPUT")).toBe(200);
    // The same invoice cannot back a second claim while this one stands.
    await expect(
      raiseInstalmentRequests(preparer, { upTo: new Date(Date.UTC(2026, 11, 1)), bankAccountId: bankId, method: "BANK_TRANSFER", leaseId: lease.id, invoice: { supplierTrn: "100398471200003", invoiceNumber: `INV-${tag}-V1`, invoiceDate: NOV1, fullTaxInvoice: false } }),
    ).rejects.toThrow(/already supports a VAT claim/);
  });
});

describe("LEASEFA A1/A2: a lease recognised before LEASEFA (no lessor supplier, no VAT choice)", () => {
  it("cannot raise instalments until its lessor and VAT are set; then pays with VAT", async () => {
    const lease = await createLease(preparer, base({ name: `L4 office ${tag}`, assetClass: "OFFICE", paymentAmount: 6_000, contractReference: `P-${tag}` }));
    await commenceApproved(lease.id);
    // As a lease entered before LEASEFA: no supplier and no VAT choice.
    await db.lease.update({ where: { id: lease.id }, data: { supplierId: null, vatTreatment: null, taxCodeId: null } });
    await expect(raiseInstalmentRequests(preparer, { upTo: NOV1, bankAccountId: bankId, method: "BANK_TRANSFER", leaseId: lease.id })).rejects.toThrow(/no lessor supplier/);
    // M1: a company-wide request skips it and lists it, without failing the batch.
    const report = await raiseInstalmentRequestsReport(preparer, { upTo: NOV1, bankAccountId: bankId, method: "BANK_TRANSFER" }).catch((e: Error) => ({ numbers: [] as string[], skipped: [], error: e.message }));
    if ("error" in report) expect(report.error).toMatch(/Every lease due needs its lessor and VAT/);
    else expect(report.skipped.map((l) => l.id)).toContain(lease.id);
    if (!("error" in report)) for (const n of report.numbers) await db.generalPaymentRequest.updateMany({ where: { companyId, number: n }, data: { status: "CANCELLED" } });
    await setLeaseLessorAndVat(preparer, lease.id, { supplierId, vatTreatment: "STANDARD", taxCodeId: srId, vatReason: null, expenseAccountId: null });
    // B3: a lessor once set is not changed here.
    await expect(setLeaseLessorAndVat(preparer, lease.id, { supplierId, vatTreatment: "OUT_OF_SCOPE", taxCodeId: null, vatReason: "Lessor not registered for VAT", expenseAccountId: null })).rejects.toThrow(/already has its lessor/);
    const audited = await db.auditLog.count({ where: { companyId, entityId: lease.id, action: "lease.lessorVat" } });
    expect(audited).toBe(1);
    const [paid] = await raiseAndPay(lease.id, NOV1, { supplierTrn: "100398471200003", invoiceNumber: `INV-${tag}-P1`, invoiceDate: NOV1, fullTaxInvoice: false });
    expect(Number(paid.amount)).toBe(6_300);
  });
});

describe("LEASEFA B2: blocked VAT on a vehicle lease (ER Art 53(1)(b))", () => {
  it("Dr 2330 4,000 / Dr expense 200 / Cr bank 4,200, nothing in box 9", async () => {
    const blk = await db.taxCode.findFirstOrThrow({ where: { companyId, code: "SR-BLK-VEH" } });
    await expect(createLease(preparer, base({ name: `L5 car ${tag}`, assetClass: "VEHICLE", paymentAmount: 4_000, taxCodeId: blk.id, contractReference: `B-${tag}` }))).rejects.toThrow(/does not recover all the VAT/);
    const lease = await createLease(preparer, base({ name: `L5 car ${tag}`, assetClass: "VEHICLE", paymentAmount: 4_000, taxCodeId: blk.id, expenseAccountId: rentId, contractReference: `B-${tag}` }));
    await commenceApproved(lease.id);
    const [paid] = await raiseAndPay(lease.id, NOV1, null);
    expect(Number(paid.amount)).toBe(4_200);
    const liability = await findRoleAccount(db, companyId, "LEASE_LIABILITY");
    const { by } = await linesOf(paid.journalEntryId!);
    expect(by((l) => l.accountId === liability!.id)).toBe(4_000);
    expect(by((l) => l.accountId === rentId)).toBe(200);
    expect(by((l) => l.account.systemKey === "VAT_INPUT")).toBe(0);
    expect(await db.vatClaimEvidence.count({ where: { journalEntryId: paid.journalEntryId! } })).toBe(0);
    const box9 = (await expenseVatEntries(await ctx())).filter((e) => e.ledgerKey === `GeneralPaymentRequest:${paid.id}`);
    expect(box9.reduce((t, e) => t + Number(e.vat), 0)).toBe(0);
  });
});

describe("LEASEFA A1 (LS-01b): a short-term lease's payments are charged to its expense", () => {
  it("exempt residential short-term: 2,000 to rent expense, no VAT", async () => {
    const lease = await createLease(
      preparer,
      base({ name: `L3 rooms ${tag}`, assetClass: "LABOUR_CAMP", paymentAmount: 2_000, endDate: new Date(Date.UTC(2027, 3, 30)), exemption: "SHORT_TERM", expenseAccountId: rentId, vatTreatment: "EXEMPT", taxCodeId: exResId, vatReason: "Residential tenancy for staff rooms" }),
    );
    await commenceApproved(lease.id);
    expect((await db.lease.findUniqueOrThrow({ where: { id: lease.id } })).status).toBe("EXEMPT");
    const [paid] = await raiseAndPay(lease.id, NOV1, null);
    expect(Number(paid.amount)).toBe(2_000);
    const { by } = await linesOf(paid.journalEntryId!);
    expect(by((l) => l.accountId === rentId)).toBe(2_000);
    expect(by((l) => l.account.systemKey === "VAT_INPUT")).toBe(0);
  });
});

describe("LEASEFA A3/A4: no disposal to a group company; no control account as a capitalisation source", () => {
  it("refuses a disposal to a group customer", async () => {
    const asset = await db.fixedAsset.findFirstOrThrow({ where: { companyId, status: { not: "DISPOSED" }, heldInCwip: false } });
    const other = await companyByCode("MAO");
    const group =
      (await db.customer.findFirst({ where: { companyId, linkedCompanyId: { not: null } } })) ??
      (await db.customer.create({ data: { companyId, code: `GRP${tag}`, name: `Group company ${tag}`, linkedCompanyId: other.id } }));
    await expect(
      requestAssetDisposal(approver, asset.id, { date: new Date(Date.UTC(2026, 10, 20)), proceeds: 1000, customerId: group.id, vatRate: 5, reason: "Sold to the group company" }),
    ).rejects.toThrow(/company transfer/);
  });
  it("refuses receivables and input VAT as the source account", async () => {
    const category = await db.assetCategory.findFirstOrThrow({ where: { companyId, isActive: true } });
    for (const key of ["AR", "VAT_INPUT"]) {
      const account = await db.account.findFirstOrThrow({ where: { companyId, systemKey: key } });
      await expect(
        createAssetReceipt(approver, { date: NOV1, source: "OTHER_ACCOUNT", sourceAccountId: account.id, lines: [{ code: `A4${tag}${key}`.slice(0, 20), name: "A4 test", categoryId: category.id, amount: 100 }] }),
      ).rejects.toThrow(/control account/);
    }
  });
});

describe("LEASEFA A6: yearly useful-life review", () => {
  it("records a kept and a changed estimate; the asset leaves the waiting list", async () => {
    const before = await lifeReviewsMissing(companyId, 2026);
    expect(before.length).toBeGreaterThan(0);
    const [first] = before;
    const out = await recordLifeReview(approver, { year: 2026, assetId: first.id, usefulLifeMonths: first.usefulLifeMonths + 12, residualValue: first.residualValue, note: "Condition better than expected" });
    expect(out.changed).toBe(true);
    const asset = await db.fixedAsset.findUniqueOrThrow({ where: { id: first.id } });
    expect(asset.usefulLifeMonths).toBe(first.usefulLifeMonths + 12);
    expect(asset.revisedAt).not.toBeNull();
    expect((await lifeReviewsMissing(companyId, 2026)).some((a) => a.id === first.id)).toBe(false);
    await expect(recordLifeReview(approver, { year: 2026, assetId: first.id, usefulLifeMonths: asset.usefulLifeMonths, residualValue: 0 })).rejects.toThrow(/already been reviewed/);
  });
});

describe("LEASEFA: the books still agree", () => {
  it("the ledger checks of DWL pass (VAT awaiting tax invoice, lease liability)", async () => {
    const checks = await runLedgerChecks({ companyCodes: ["DWL"] });
    const failing = checks.filter((c) => !c.pass && /VAT awaiting|lease|Lease/i.test(c.check));
    expect(failing.map((c) => `${c.check}: ${c.detail}`)).toEqual([]);
  });
});
