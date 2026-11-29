import { randomUUID } from "node:crypto";
import {
  billReadingFrom,
  FINANCE_DEFAULTS,
  type FinanceGrant,
  type FinanceSettings,
} from "@payroll/contract";
import { BILL_RULE_DEFS } from "@payroll/engine";
import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { applyFinanceSettings } from "../src/ledger/module";
import {
  addOwner,
  seedCompany,
  type Seeded,
  type SeedUser,
} from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

const SETTINGS: FinanceSettings = { ...FINANCE_DEFAULTS.bank,
  entities: [{ code: "MAIN", name: "Main entity", nameAr: null,
    mode: "sub-ledger", fiscalYearStart: 1, vatTaxYearEnd: null,
    lockPolicy: "strict", glExportTarget: null,
    apportionmentMethod: null, extMap: {} }] };

const IBAN = "AE070331234567890123456";
const TRN = "100123456700003";

const line = (over: Record<string, unknown> = {}) => ({
  description: "Annual licence", quantity: "1", unitPrice: "1000.00",
  net: "1000.00", vat: "50.00", accountCode: "6120", taxCode: "SR",
  treatment: "standard", ...over });

const content = (supplierId: string, over: Record<string, unknown> = {}) =>
  ({ supplierId, kind: "bill", number: "INV-1", issueDate: "2026-11-02",
    supplyDate: "2026-11-02", dueDate: "2026-12-02", currency: "AED",
    exchangeRate: null, lines: [line()], stated: { net: "1000.00",
      vat: "50.00", gross: "1050.00" }, facts: { taxInvoiceHeld: true,
      paymentMethod: "transfer", eInvoiceKept: null },
    poReference: null, precedingBillId: null, ...over });

/** A bill body of another size, so tests do not look like duplicates. */
const sized = (net: number) => {
  const vat = net / 20;
  const w = (n: number) => `${n}.00`;
  return { lines: [line({ net: w(net), vat: w(vat), unitPrice: w(net) })],
    stated: { net: w(net), vat: w(vat), gross: w(net + vat) } };
};

const XML = (number: string, trn = TRN) => `<?xml version="1.0"?>
<Invoice xmlns="urn:example:invoice">
  <ID>${number}</ID><IssueDate>2026-11-03</IssueDate>
  <DocumentCurrencyCode>AED</DocumentCurrencyCode>
  <AccountingSupplierParty><Party>
    <PartyLegalEntity><RegistrationName>Acme</RegistrationName>
    </PartyLegalEntity>
    <PartyTaxScheme><CompanyID>${trn}</CompanyID></PartyTaxScheme>
  </Party></AccountingSupplierParty>
  <LegalMonetaryTotal><TaxExclusiveAmount>200.00</TaxExclusiveAmount>
    <TaxInclusiveAmount>210.00</TaxInclusiveAmount></LegalMonetaryTotal>
  <TaxTotal><TaxAmount>10.00</TaxAmount></TaxTotal>
  <InvoiceLine><ID>1</ID><InvoicedQuantity>2</InvoicedQuantity>
    <LineExtensionAmount>200.00</LineExtensionAmount>
    <TaxTotal><TaxAmount>10.00</TaxAmount></TaxTotal>
    <Item><Name>Hosting</Name></Item>
    <Price><PriceAmount>100.00</PriceAmount></Price>
  </InvoiceLine>
</Invoice>`;

/**
 * Payables end to end: suppliers and their sealed bank detail, a bill
 * from draft through the spine to a booked journal under a bill rule
 * that is itself proposed and signed off, duplicates, inbound XML,
 * readings, credit notes and payment proposals.
 */
describe("payables routes", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let s: Seeded;
  let owner2: SeedUser;
  let entity: string;
  let supplier: string;
  const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  const q = (p: string) => `${p}?entityId=${entity}`;
  const give = async (u: SeedUser, ...grants: FinanceGrant[]) => {
    for (const g of grants) {
      const id = randomUUID();
      await ctx.deps.db.query(
        `INSERT INTO finance_grants (id, company_id, entity_id, user_id,
           grant_name, expires_at, proposed_by, proposed_at)
         VALUES ($1, $2, $3, $4, $5, '2027-12-01T00:00:00Z', $6, $7)`,
        [id, s.companyId, entity, u.userId, g, randomUUID(),
          "2026-03-01T08:00:00.000Z"]);
      await ctx.deps.db.query(
        `UPDATE finance_grants SET status = 'active', decided_by = $2,
           decided_at = $3, step_up_checked = true WHERE id = $1`,
        [id, randomUUID(), "2026-03-01T08:00:00.000Z"]);
    }
  };
  const decide = (u: SeedUser, approvalId: string, verb = "approve") =>
    as(u, "POST", `/v1/approvals/${approvalId}/${verb}`, verb === "approve"
      ? { stepOrder: 1 } : { stepOrder: 1, note: "Not as drafted" });
  const bill = async (over: Record<string, unknown> = {},
    who: SeedUser = s.hr) => as(who, "POST", "/v1/payables/bills",
    { entityId: entity, ...content(supplier, over) });
  const submitted = async (over: Record<string, unknown> = {}) => {
    const b = await bill(over);
    expect(b.status, b.text).toBe(201);
    const r = await as(s.hr, "POST",
      `/v1/payables/bills/${b.body.id}/submit`, {});
    expect(r.status, r.text).toBe(200);
    return r.body;
  };
  const runPosting = () => as(s.owner, "POST", q("/v1/ledger/posting/run"));

  beforeAll(async () => {
    ctx = await makeApp();
    s = await seedCompany(ctx, "payables");
    owner2 = await addOwner(ctx, s);
    await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: s.owner.userId }, (tx) => applyFinanceSettings(tx,
      { companyId: s.companyId, userId: s.owner.userId,
        at: "2026-03-01T08:00:00.000Z", newId: () => randomUUID() },
      SETTINGS));
    const [e] = await ctx.deps.db.query<{ id: string }>(
      "SELECT id FROM ledger_entities WHERE company_id = $1",
      [s.companyId]);
    entity = e!.id;
    await give(s.hr, "prepare");
    await give(s.manager, "approve");
    await give(owner2, "approve", "manage-rules");
    await give(s.owner, "manage-rules", "prepare");
  });

  it("a member with no finance grant reads and writes nothing",
    async () => {
      const r = await as(s.employee, "GET", q("/v1/payables/suppliers"));
      expect(r.status).toBe(403);
      expect(r.body.error.code).toBe("GRANT_REQUIRED");
      const w = await as(s.employee, "POST", "/v1/payables/suppliers", {
        entityId: entity, name: "X", kind: "company" });
      expect(w.body.error.code).toBe("GRANT_REQUIRED");
    });

  it("a supplier keeps an Arabic name, and a TRN once", async () => {
    const r = await as(s.hr, "POST", "/v1/payables/suppliers", {
      entityId: entity, name: "Acme Software LLC",
      nameAr: "شركة أكمي للبرمجيات", kind: "company", trn: TRN,
      address: "Dubai" });
    expect(r.status, r.text).toBe(201);
    expect(r.body).toMatchObject({ nameAr: "شركة أكمي للبرمجيات",
      bankKind: "none", bankHint: null, verification: {
        state: "never-checked" } });
    supplier = r.body.id;
    const again = await as(s.hr, "POST", "/v1/payables/suppliers", {
      entityId: entity, name: "Other", kind: "company", trn: TRN });
    expect(again.body.error.code).toBe("SUPPLIER_TRN_TAKEN");
  });

  it("a bank detail changes only by an approved request", async () => {
    const r = await as(s.hr, "POST",
      `/v1/payables/suppliers/${supplier}/bank-changes`, {
        bank: { kind: "ae-iban", iban: IBAN }, reason: "New contract" });
    expect(r.status, r.text).toBe(201);
    const before = await as(s.hr, "GET", q("/v1/payables/suppliers"));
    expect(before.body.items[0]).toMatchObject({ bankKind: "none",
      bankVersion: 0 });
    const twice = await as(s.hr, "POST",
      `/v1/payables/suppliers/${supplier}/bank-changes`, {
        bank: { kind: "ae-iban", iban: IBAN }, reason: "Again please" });
    expect(twice.body.error.code).toBe("BANK_CHANGE_OPEN");
    expect((await decide(s.hr, r.body.approvalId)).status).toBe(403);
    const ok = await decide(s.manager, r.body.approvalId);
    expect(ok.status, ok.text).toBe(200);
    const after = await as(s.hr, "GET", q("/v1/payables/suppliers"));
    expect(after.body.items[0]).toMatchObject({ bankKind: "ae-iban",
      bankVersion: 1, bankHint: "AE..3456" });
    expect(after.text).not.toContain(IBAN);
    const [raw] = await ctx.deps.db.query<{ bank_enc: string }>(
      "SELECT bank_enc FROM suppliers WHERE id = $1", [supplier]);
    expect(raw!.bank_enc).not.toContain("0331234");
  });

  it("the database refuses a bank detail written around the request",
    async () => {
      await expect(ctx.deps.db.query(
        "UPDATE suppliers SET bank_enc = 'x', bank_kind = 'foreign', " +
        "bank_version = bank_version + 1 WHERE id = $1", [supplier]))
        .rejects.toThrow(/approved change/);
    });

  it("an overseas supplier takes a foreign bank detail, not an AE IBAN",
    async () => {
      const o = await as(s.hr, "POST", "/v1/payables/suppliers", {
        entityId: entity, name: "Cloud Inc", kind: "overseas",
        country: "US" });
      const bad = await as(s.hr, "POST",
        `/v1/payables/suppliers/${o.body.id}/bank-changes`, {
          bank: { kind: "ae-iban", iban: IBAN }, reason: "Wrong kind" });
      expect(bad.body.error.code).toBe("BANK_KIND_MISMATCH");
      const ok = await as(s.hr, "POST",
        `/v1/payables/suppliers/${o.body.id}/bank-changes`, {
          bank: { kind: "foreign", bic: "CHASUS33",
            accountNumber: "123456789012", bankCountry: "US" },
          reason: "Overseas supplier" });
      expect(ok.status, ok.text).toBe(201);
      await decide(s.manager, ok.body.approvalId);
      const list = await as(s.hr, "GET", q("/v1/payables/suppliers"));
      expect(list.body.items.find((x: { id: string }) =>
        x.id === o.body.id)).toMatchObject({ bankKind: "foreign",
        bankHint: "US..9012" });
    });

  it("a person's check of a supplier is recorded with its method",
    async () => {
      const r = await as(s.hr, "POST",
        `/v1/payables/suppliers/${supplier}/verifications`, {
          outcome: "verified", method: "portal-screenshot" });
      expect(r.status, r.text).toBe(201);
      const list = await as(s.hr, "GET", q("/v1/payables/suppliers"));
      expect(list.body.items.find((x: { id: string }) =>
        x.id === supplier).verification).toMatchObject({
        state: "verified", method: "portal-screenshot" });
    });

  it("a bill cannot be coded to a pay account or an unknown tax code",
    async () => {
      const pay = await bill({ lines: [line({ accountCode: "5010" })] });
      expect(pay.body.error.code).toBe("BILL_ON_PAY_ACCOUNT");
      const tax = await bill({ lines: [line({ taxCode: "ZZ" })] });
      expect(tax.body.error.code).toBe("TAX_CODE_UNKNOWN");
    });

  it("a doctored bill shows what disagrees and cannot be submitted",
    async () => {
      const b = await bill({ number: "BAD-1", stated: { net: "900.00",
        vat: "50.00", gross: "1050.00" } });
      expect(b.status, b.text).toBe(201);
      expect(b.body.findings.map((f: { code: string }) => f.code))
        .toContain("LINES_NOT_TOTAL");
      const r = await as(s.hr, "POST",
        `/v1/payables/bills/${b.body.id}/submit`, {});
      expect(r.status).toBe(422);
      expect(r.body.error.code).toBe("BILL_HAS_ERRORS");
      expect(b.body.status).toBe("draft");
    });

  it("a bill: submit, a maker cannot sign off, the manager does, "
    + "and nothing is booked until a bill rule is signed off", async () => {
    const b = await submitted();
    expect(b.status).toBe("submitted");
    expect(b.statusWord).toBe("Waiting for sign-off");
    expect(b.supplierVerified).toBe("verified");
    expect(b.match).toEqual({ status: "no-order-on-file" });
    const edit = await as(s.hr, "PUT", `/v1/payables/bills/${b.id}`,
      content(supplier));
    expect(edit.body.error.code).toBe("BILL_NOT_DRAFT");
    const inbox = await as(s.manager, "GET", "/v1/approvals/inbox");
    const task = inbox.body.items.find((t: { approvalId: string }) =>
      t.approvalId === b.approvalId);
    expect(task.summary).toMatchObject({ title: "Supplier bill",
      total: "1050.00", employeeName: "Acme Software LLC" });
    expect((await decide(s.hr, b.approvalId)).status).toBe(403);
    expect((await decide(s.manager, b.approvalId)).status).toBe(200);
    const signed = await as(s.hr, "GET", `/v1/payables/bills/${b.id}`);
    expect(signed.body.status).toBe("signed-off");
    // No rule yet: the run raises an exception and posts nothing.
    expect((await as(s.owner, "POST", q("/v1/ledger/posting-worker"), {}))
      .status).toBe(201);
    const run = await runPosting();
    expect(run.body).toMatchObject({ posted: 0 });
    expect(run.body.exceptions[0]).toMatchObject({ code: "NO_RULE" });
    // Propose both bill rules; a second holder signs them off.
    for (const d of BILL_RULE_DEFS) {
      const pr = await as(s.owner, "POST", "/v1/ledger/rules", {
        entityId: entity, ruleId: d.ruleId, event: d.event,
        series: d.series, effectiveFrom: "2026-01-01", lines: d.lines });
      expect(pr.status, pr.text).toBe(204);
      expect((await as(s.owner, "POST", q(`/v1/ledger/rules/${d.ruleId}` +
        "/1/sign-off"))).status).toBe(403);
      const so = await as(owner2, "POST", q(`/v1/ledger/rules/${d.ruleId}` +
        "/1/sign-off"));
      expect(so.status, so.text).toBe(204);
    }
    const again = await runPosting();
    expect(again.body, again.text).toMatchObject({ posted: 1,
      exceptions: [] });
    const done = await as(s.hr, "GET", `/v1/payables/bills/${b.id}`);
    expect(done.body.status).toBe("booked");
    expect(done.body.journalId).not.toBeNull();
    const j = await as(s.owner, "GET", `/v1/ledger/journals/${
      done.body.journalId}?entityId=${entity}`);
    expect(j.body).toMatchObject({ ruleId: "bill", ruleVersion: 1,
      origin: "system", masked: false, totalDebit: "1050.00" });
    const byCode = (c: string) => j.body.lines.find((l: {
      accountCode: string }) => l.accountCode === c);
    expect(byCode("6120").debit).toBe("1000.00");
    expect(byCode("1415").debit).toBe("50.00");
    expect(byCode("2010").credit).toBe("1050.00");
    const [tax] = await ctx.deps.db.query<{ tax_code: string;
      vat_amount: bigint }>(
      "SELECT tax_code, vat_amount FROM journal_lines WHERE " +
      "account_code = '6120' AND journal_id = $1", [done.body.journalId]);
    expect(tax).toMatchObject({ tax_code: "SR", vat_amount: 5000n });
    const batches = await ctx.deps.db.query(
      "SELECT 1 FROM gl_batch_journals WHERE journal_id = $1",
      [done.body.journalId]);
    expect(batches).toHaveLength(1);
    expect((await runPosting()).body).toMatchObject({ posted: 0 });
  });

  it("a duplicate needs a reason, and the same file is named",
    async () => {
      const b = await bill();
      const r = await as(s.hr, "POST",
        `/v1/payables/bills/${b.body.id}/submit`, {});
      expect(r.body.error.code).toBe("DUPLICATE_NEEDS_REASON");
      const got = await as(s.hr, "GET", `/v1/payables/bills/${b.body.id}`);
      expect(got.body.duplicates[0].kind).toBe("same-number");
      const ok = await as(s.hr, "POST",
        `/v1/payables/bills/${b.body.id}/submit`,
        { overrideReason: "Re-issued after a correction" });
      expect(ok.status, ok.text).toBe(200);
      expect(ok.body.dupOverridden).toBe(true);
      await decide(s.manager, ok.body.approvalId, "reject");
      const closed = await as(s.hr, "GET", `/v1/payables/bills/${
        b.body.id}`);
      expect(closed.body.status).toBe("declined");
      expect(closed.body.statusWord).toBe("Declined");
    });

  it("a returned bill is a draft again and can be edited", async () => {
    const b = await submitted({ number: "RET-1", ...sized(300) });
    expect((await decide(s.manager, b.approvalId, "return")).status)
      .toBe(200);
    const back = await as(s.hr, "GET", `/v1/payables/bills/${b.id}`);
    expect(back.body.status).toBe("draft");
    const fix = await as(s.hr, "PUT", `/v1/payables/bills/${b.id}`,
      content(supplier, { number: "RET-1B", ...sized(300) }));
    expect(fix.status, fix.text).toBe(200);
    expect(fix.body.number).toBe("RET-1B");
  });

  it("a received XML becomes an unvalidated draft that cannot post "
    + "until a person codes it", async () => {
    // A supplier with no history: nothing is suggested, nothing inferred.
    const fresh = await as(s.hr, "POST", "/v1/payables/suppliers", {
      entityId: entity, name: "Fresh Ltd", kind: "company",
      trn: "100222222200003" });
    const r = await as(s.hr, "POST", "/v1/payables/bills/from-xml", {
      entityId: entity, xml: XML("X-1", "100222222200003") });
    expect(r.status, r.text).toBe(201);
    expect(r.body).toMatchObject({ source: "xml", status: "draft",
      supplierId: fresh.body.id, number: "X-1",
      facts: { eInvoiceKept: true } });
    expect(r.body.lines[0]).toMatchObject({ taxCode: "UND",
      treatment: "undetermined", accountCode: null });
    expect(r.body.unverified.map((u: { code: string }) => u.code))
      .toContain("EINVOICE_FIELD_LIST_NOT_APPLIED");
    expect(r.text).not.toMatch(/compliant|certified|lawful|valid invoice/i);
    const sub = await as(s.hr, "POST",
      `/v1/payables/bills/${r.body.id}/submit`, {});
    expect(sub.body.error.code).toBe("BILL_UNCODED");
    const [row] = await ctx.deps.db.query<{ xml_enc: string;
      sha256: string }>("SELECT xml_enc, sha256 FROM document_reads WHERE " +
      "id = $1", [r.body.readId]);
    expect(row!.xml_enc).not.toContain("Hosting");
    const audit = await ctx.deps.db.query<{ data: unknown }>(
      "SELECT data FROM audit_events WHERE action = " +
      "'payables.document-read'");
    expect(JSON.stringify(audit)).toContain(row!.sha256);
    expect(JSON.stringify(audit)).not.toContain("Hosting");
    await expect(ctx.deps.db.query(
      "UPDATE document_reads SET sha256 = $2 WHERE id = $1",
      [r.body.readId, "0".repeat(64)])).rejects.toThrow();
    const twice = await as(s.hr, "POST", "/v1/payables/bills/from-xml", {
      entityId: entity, xml: XML("X-1", "100222222200003") });
    expect(twice.body.duplicates.map((d: { kind: string }) => d.kind))
      .toContain("same-file");
  });

  it("an XML with a type declaration or an unknown supplier is refused",
    async () => {
      const xxe = XML("X-2").replace("<Invoice", "<!DOCTYPE d [<!ENTITY x "
        + "SYSTEM \"file:///etc/passwd\">]><Invoice");
      const a = await as(s.hr, "POST", "/v1/payables/bills/from-xml", {
        entityId: entity, xml: xxe });
      expect(a.status).toBe(422);
      expect(a.body.error.code).toBe("XML_REFUSED");
      const b = await as(s.hr, "POST", "/v1/payables/bills/from-xml", {
        entityId: entity, xml: XML("X-3", "100999999900003") });
      expect(b.body.error.code).toBe("READING_SUPPLIER_UNKNOWN");
    });

  it("a reading becomes a draft with the supplier's last coding, and "
    + "a doctored total shows", async () => {
    const f = (value: string) => ({ value, confidence: 0.9,
      source: "text-layer" });
    const r = await as(s.hr, "POST", "/v1/payables/bills/from-reading", {
      entityId: entity, reading: { readerId: "demo", readerKind: "demo",
        fileId: null, sha256: "c".repeat(64), fields: { trn: f(TRN),
          number: f("R-9"), issueDate: f("2026-11-05"), currency: f("AED"),
          subtotal: f("500.00"), vat: f("25.00"), total: f("999.00") },
        lines: [{ description: "Support", quantity: "1",
          unitPrice: "500.00", net: "500.00", vat: "25.00" }] } });
    expect(r.status, r.text).toBe(201);
    expect(r.body.source).toBe("reading");
    expect(r.body.lines[0]).toMatchObject({ accountCode: "6120",
      taxCode: "UND", treatment: "undetermined" });
    expect(r.body.facts.codingBasis).toContain("last used");
    expect(r.body.findings.map((f2: { code: string }) => f2.code))
      .toContain("GROSS_NOT_NET_PLUS_VAT");
    const bad = await as(s.hr, "POST", "/v1/payables/bills/from-reading", {
      entityId: entity, reading: { readerId: "demo", readerKind: "demo",
        fileId: null, sha256: "d".repeat(64), fields: { trn: f("1") },
        lines: [] } });
    expect(bad.body.error.code).toBe("READING_SUPPLIER_UNKNOWN");
    const sneaky = await as(s.hr, "POST", "/v1/payables/bills/from-reading",
      { entityId: entity, reading: { readerId: "demo", readerKind: "demo",
        fileId: null, sha256: "d".repeat(64), fields: { trn: f(TRN),
          supplier: f("Acme‮evil") }, lines: [] } });
    expect(sneaky.status).toBe(400);
  });

  it("an uploaded file is claimed by its uploader only, once, before "
    + "anything is written", async () => {
    const fid = randomUUID();
    const sha = "9".repeat(64);
    await ctx.deps.db.query(
      `INSERT INTO files (id, company_id, name, mime, size, sha256,
         blob_key, uploaded_by, uploaded_at) VALUES ($1, $2, 'a.pdf',
         'application/pdf', 10, $3, $4, $5, now())`,
      [fid, s.companyId, sha, `${s.companyId}/files/${fid}`,
        s.hr.userId]);
    const f = (v: string) => ({ value: v, confidence: 0.9,
      source: "text-layer" });
    const body = (hash: string) => ({ entityId: entity, reading: {
      readerId: "demo", readerKind: "demo", fileId: fid, sha256: hash,
      fields: { trn: f(TRN) }, lines: [] } });
    const reads = async () => (await ctx.deps.db.query(
      "SELECT 1 FROM document_reads")).length;
    const before = await reads();
    const other = await as(s.owner, "POST",
      "/v1/payables/bills/from-reading", body(sha));
    expect(other.body.error.code).toBe("READING_REFUSED");
    const wrong = await as(s.hr, "POST", "/v1/payables/bills/from-reading",
      body("8".repeat(64)));
    expect(wrong.body.error.code).toBe("READING_REFUSED");
    expect(await reads()).toBe(before);
    const ok = await as(s.hr, "POST", "/v1/payables/bills/from-reading",
      body(sha));
    expect(ok.status, ok.text).toBe(201);
    const [row] = await ctx.deps.db.query<{ attached_to: string }>(
      "SELECT attached_to FROM files WHERE id = $1", [fid]);
    expect(row!.attached_to).toBe(`bill:${ok.body.id}`);
    const twice = await as(s.hr, "POST", "/v1/payables/bills/from-reading",
      body(sha));
    expect(twice.body.error.code).toBe("READING_REFUSED");
  });

  it("an unreadable amount is an error, never zero; history codes the "
    + "account but never the tax treatment; reverse charge is refused",
  async () => {
    const f = (value: string) => ({ value, confidence: 0.9,
      source: "text-layer" });
    const r = await as(s.hr, "POST", "/v1/payables/bills/from-reading", {
      entityId: entity, reading: { readerId: "demo", readerKind: "demo",
        fileId: null, sha256: "b".repeat(64), fields: { trn: f(TRN),
          number: f("U-1"), issueDate: f("2026-11-06"),
          total: f("1,050.00") }, lines: [] } });
    expect(r.status, r.text).toBe(201);
    expect(r.body.findings).toContainEqual(expect.objectContaining(
      { code: "UNREADABLE_FIELD", severity: "error" }));
    const x = await as(s.hr, "POST", "/v1/payables/bills/from-xml", {
      entityId: entity, xml: XML("X-9").replace("200.00", "2,00.0") });
    expect(x.status, x.text).toBe(201);
    expect(x.body.lines[0]).toMatchObject({ accountCode: "6120",
      taxCode: "UND", treatment: "undetermined" });
    expect(x.body.findings.map((q2: { code: string }) => q2.code))
      .toContain("UNREADABLE_FIELD");
    const rc = await bill({ number: "RC-1", ...sized(700),
      lines: [line({ treatment: "reverse-charge", taxCode: "RC",
        net: "700.00", vat: "35.00" })] });
    expect(rc.body.findings.map((q2: { code: string }) => q2.code))
      .toContain("REVERSE_CHARGE_NOT_BUILT");
    const sub = await as(s.hr, "POST",
      `/v1/payables/bills/${rc.body.id}/submit`, {});
    expect(sub.body.error.code).toBe("BILL_HAS_ERRORS");
  });

  it("another company cannot reach any payables route by id", async () => {
    const o = await seedCompany(ctx, "payables-other");
    const them = (m: string, p: string, b?: unknown) =>
      call(ctx.app, o.owner.token, o.companyId, m, p, b);
    const [b0] = await ctx.deps.db.query<{ id: string }>(
      "SELECT id FROM bills LIMIT 1");
    for (const [m, p] of [["GET", q("/v1/payables/suppliers")],
      ["GET", q("/v1/payables/bills")],
      ["GET", q("/v1/payables/payment-batches")],
      ["GET", `/v1/payables/bills/${b0!.id}`],
      ["POST", `/v1/payables/bills/${b0!.id}/submit`],
      ["POST", `/v1/payables/suppliers/${supplier}/verifications`]]) {
      const r = await them(m!, p!, m === "POST" ? (p!.endsWith("submit")
        ? {} : { outcome: "verified", method: "printout" }) : undefined);
      expect(r.status, p).toBe(404);
    }
  });

  it("a credit note posts with its sides flipped", async () => {
    const [orig] = await ctx.deps.db.query<{ id: string }>(
      "SELECT id FROM bills WHERE status = 'booked' LIMIT 1");
    const c = await as(s.hr, "POST", "/v1/payables/bills", {
      entityId: entity, ...content(supplier, { kind: "credit-note",
        number: "CN-1", precedingBillId: orig!.id, lines: [line({
          net: "200.00", vat: "10.00" })], stated: { net: "200.00",
          vat: "10.00", gross: "210.00" } }) });
    expect(c.status, c.text).toBe(201);
    const sub = await as(s.hr, "POST",
      `/v1/payables/bills/${c.body.id}/submit`, {});
    expect(sub.status, sub.text).toBe(200);
    expect((await decide(s.manager, sub.body.approvalId)).status)
      .toBe(200);
    expect((await runPosting()).body).toMatchObject({ posted: 1 });
    const got = await as(s.hr, "GET", `/v1/payables/bills/${c.body.id}`);
    const j = await as(s.owner, "GET", `/v1/ledger/journals/${
      got.body.journalId}?entityId=${entity}`);
    expect(j.body.ruleId).toBe("bill-credit-note");
    expect(j.body.lines.find((l: { accountCode: string }) =>
      l.accountCode === "2010").debit).toBe("210.00");
    expect(j.body.lines.find((l: { accountCode: string }) =>
      l.accountCode === "6120").credit).toBe("200.00");
  });

  it("a payment batch is a proposal: booked bills only, one live "
    + "proposal each, no file, and a changed bank detail stops the "
    + "sign-off", async () => {
    const [booked] = await ctx.deps.db.query<{ id: string }>(
      "SELECT id FROM bills WHERE status = 'booked' AND kind = 'bill'");
    const draft = await bill({ number: "D-1", lines: [line({
      net: "10.00", vat: "0.50" })], stated: { net: "10.00", vat: "0.50",
      gross: "10.50" } });
    const nb = await as(s.hr, "POST", "/v1/payables/payment-batches", {
      entityId: entity, billIds: [draft.body.id] });
    expect(nb.body.error.code).toBe("BATCH_BILL_NOT_BOOKED");
    const r = await as(s.hr, "POST", "/v1/payables/payment-batches", {
      entityId: entity, billIds: [booked!.id] });
    expect(r.status, r.text).toBe(201);
    expect(r.body).toMatchObject({ status: "proposed", total: "1050.00",
      file: { available: false } });
    expect(r.body.note).toContain("moves no money");
    const taken = await as(s.hr, "POST", "/v1/payables/payment-batches", {
      entityId: entity, billIds: [booked!.id] });
    expect(taken.body.error.code).toBe("BATCH_BILL_TAKEN");
    // The bank detail moves after the proposal: the sign-off is refused.
    const chg = await as(s.hr, "POST",
      `/v1/payables/suppliers/${supplier}/bank-changes`, {
        bank: { kind: "ae-iban", iban: "AE850261234567890123456" },
        reason: "Bank moved" });
    await decide(s.manager, chg.body.approvalId);
    const refused = await decide(s.manager, r.body.approvalId);
    expect(refused.status).toBe(409);
    expect(refused.body.error.code).toBe("BATCH_BANK_CHANGED");
    expect((await decide(s.manager, r.body.approvalId, "reject")).status)
      .toBe(200);
    const list = await as(s.hr, "GET", q("/v1/payables/payment-batches"));
    expect(list.body.items[0]).toMatchObject({ status: "declined",
      items: [{ live: false }] });
    const [moved] = await ctx.deps.db.query(
      "SELECT 1 FROM journals WHERE source_type = 'payment-batch'");
    expect(moved).toBeUndefined();
    // A new proposal is allowed once the first one is declined.
    const again = await as(s.hr, "POST", "/v1/payables/payment-batches", {
      entityId: entity, billIds: [booked!.id] });
    expect(again.status, again.text).toBe(201);
    expect((await decide(s.manager, again.body.approvalId)).status)
      .toBe(200);
  });

  it("a submitted bill is frozen in the database", async () => {
    const b = await submitted({ number: "FRZ-1", ...sized(400) });
    await expect(ctx.deps.db.query(
      "UPDATE bills SET number = 'CHANGED' WHERE id = $1", [b.id]))
      .rejects.toThrow(/frozen/);
    await expect(ctx.deps.db.query(
      "UPDATE bills SET lines = '[]' WHERE id = $1", [b.id]))
      .rejects.toThrow(/frozen/);
    await expect(ctx.deps.db.query(
      "UPDATE bills SET status = 'booked' WHERE id = $1", [b.id]))
      .rejects.toThrow(/cannot move/);
    await expect(ctx.deps.db.query("DELETE FROM bills WHERE id = $1",
      [b.id])).rejects.toThrow();
  });

  it("the document reader's result, mapped, lands as a draft bill and "
    + "nothing more", async () => {
    const f = (key: string, value: string) => ({ key, value,
      confidence: "check" as const, source: "text-layer" as const,
      region: { page: 1 } });
    const mapped = billReadingFrom({ ok: true, docClass: "invoice",
      fields: [f("trn", TRN), f("number", "MAP-1"),
        f("issueDate", "2026-11-06"), f("currency", "AED"),
        f("subtotal", "1,500.00"), f("vat", "75.00"),
        f("total", "AED 1,575.00"), f("plate", "A 1234")],
      lines: [{ description: "Support", qty: "3", unit: "500.00",
        amount: "1,500.00" }] }, { entityId: entity, readerId: "demo",
      readerKind: "demo", fileId: null, sha256: "a".repeat(64) });
    if (!mapped.ok) throw new Error("mapper refused");
    expect(mapped.notes).toEqual([{ code: "KEY_NOT_ON_A_BILL",
      key: "plate" }]);
    const before = await ctx.deps.db.query<{ n: string }>(
      `SELECT (SELECT count(*) FROM approval_requests
                WHERE subject_type = 'bill')
         + (SELECT count(*) FROM journals) AS n`);
    const r = await as(s.hr, "POST", "/v1/payables/bills/from-reading",
      mapped.body);
    expect(r.status, r.text).toBe(201);
    expect(r.body).toMatchObject({ status: "draft", source: "reading",
      approvalId: null, journalId: null, number: "MAP-1",
      stated: { net: "1500.00", vat: "75.00", gross: "1575.00" } });
    expect(r.body.facts.unread ?? []).toEqual([]);
    expect(r.body.lines[0]).toMatchObject({ net: "1500.00",
      vat: "0.00", taxCode: "UND", treatment: "undetermined" });
    const after = await ctx.deps.db.query<{ n: string }>(
      `SELECT (SELECT count(*) FROM approval_requests
                WHERE subject_type = 'bill')
         + (SELECT count(*) FROM journals) AS n`);
    expect(after[0]!.n).toBe(before[0]!.n);
    const [read] = await ctx.deps.db.query<{ fields: { fields: Record<
      string, { mark?: string; confidence: number }> } }>(
      "SELECT fields FROM document_reads WHERE id = $1", [r.body.readId]);
    expect(read!.fields.fields.number).toMatchObject({ mark: "check",
      confidence: 0.5 });
  });

  describe("tax checks and reversals (LEDGER 24bq)", () => {
    const code = (r: { body: { error: { code: string } } }) =>
      r.body.error.code;
    const submit = (id: string, reason?: string) => as(s.hr, "POST",
      `/v1/payables/bills/${id}/submit`,
      reason === undefined ? {} : { overrideReason: reason });

    it("a tax code must fit the line's treatment and a purchase",
      async () => {
        expect(code(await bill({ number: "TC-1", lines: [line({
          taxCode: "ZR" })] }))).toBe("TAX_CODE_MISMATCH");
        expect(code(await bill({ number: "TC-2", lines: [line({
          treatment: "zero-rated" })] }))).toBe("TAX_CODE_MISMATCH");
        await ctx.deps.db.query(
          "UPDATE tax_codes SET active = false WHERE code = 'EX' AND " +
          "company_id = $1", [s.companyId]);
        expect(code(await bill({ number: "TC-3", lines: [line({
          taxCode: "EX", treatment: "exempt", vat: "0.00" })] })))
          .toBe("TAX_CODE_MISMATCH");
        await ctx.deps.db.query(
          "UPDATE tax_codes SET active = true WHERE code = 'EX' AND " +
          "company_id = $1", [s.companyId]);
        const ok = await bill({ number: "TC-4", lines: [line({
          taxCode: "ZR", treatment: "zero-rated", vat: "0.00" })],
        stated: { net: "1000.00", vat: "0.00", gross: "1000.00" } });
        expect(ok.status, ok.text).toBe(201);
      });

    it("an undetermined tax line is refused at submit", async () => {
      const b = await bill({ number: "UND-1", ...sized(500), lines: [line({
        net: "500.00", vat: "25.00", taxCode: "UND",
        treatment: "undetermined" })] });
      expect(b.status, b.text).toBe(201);
      const r = await submit(b.body.id as string, "I decide this later");
      expect(code(r)).toBe("BILL_HAS_ERRORS");
    });

    it("VAT off the rate is refused unless a reason is given", async () => {
      const wrong = { lines: [line({ net: "1000.00", vat: "500.00" })],
        stated: { net: "1000.00", vat: "500.00", gross: "1500.00" } };
      const b = await bill({ number: "VAT-1", ...wrong });
      expect(b.status, b.text).toBe(201);
      expect(code(await submit(b.body.id as string)))
        .toBe("BILL_HAS_ERRORS");
      const r = await submit(b.body.id as string, "Supplier charged a fee");
      expect(r.status, r.text).toBe(200);
      const [row] = await ctx.deps.db.query<{ dup_override_reason: string }>(
        "SELECT dup_override_reason FROM bills WHERE id = $1",
        [b.body.id]);
      expect(row!.dup_override_reason).toBe("Supplier charged a fee");
      expect((await decide(s.manager, r.body.approvalId, "reject")).status)
        .toBe(200);
    });

    it("a reversed bill is no longer booked; a bill in a proposal blocks "
      + "the reversal", async () => {
      await give(s.hr, "post");
      const b = await submitted({ number: "REV-1", ...sized(600) });
      expect((await decide(s.manager, b.approvalId)).status).toBe(200);
      expect((await runPosting()).body).toMatchObject({ posted: 1 });
      const booked = await as(s.hr, "GET", `/v1/payables/bills/${b.id}`);
      expect(booked.body.status).toBe("booked");
      const journalId = booked.body.journalId as string;
      const batch = await as(s.hr, "POST", "/v1/payables/payment-batches",
        { entityId: entity, billIds: [b.id] });
      expect(batch.status, batch.text).toBe(201);
      const reverse = async () => {
        const d = await as(s.hr, "POST", "/v1/ledger/journal-drafts",
          { content: { kind: "reversal", entityId: entity, journalId } });
        expect(d.status, d.text).toBe(201);
        expect((await decide(s.manager, d.body.approvalId)).status)
          .toBe(200);
        return as(s.hr, "POST",
          `/v1/ledger/journal-drafts/${d.body.id}/post`);
      };
      expect(code(await reverse())).toBe("BILL_IN_PAYMENT_BATCH");
      expect((await decide(s.manager, batch.body.approvalId, "reject"))
        .status).toBe(200);
      const done = await reverse();
      expect(done.status, done.text).toBe(200);
      const after = await as(s.hr, "GET", `/v1/payables/bills/${b.id}`);
      expect(after.body.status).toBe("reversed");
      const again = await as(s.hr, "POST", "/v1/payables/payment-batches",
        { entityId: entity, billIds: [b.id] });
      expect(code(again)).toBe("BATCH_BILL_NOT_BOOKED");
    });
  });
});
