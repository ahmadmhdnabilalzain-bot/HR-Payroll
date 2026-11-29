import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  BILL_RULE_DEFS,
  billEvent,
  checkBill,
  dryRun,
  draftFromReading,
  evaluateRule,
  findDuplicates,
  ledgerFils,
  parseXmlStrict,
  readInvoiceXml,
  SAMPLE_BILLS,
  submittable,
  threeWayMatch,
  type BillDraft,
  type BillLine,
  type PostingRule,
} from "../src";

const L = (n: bigint) => ledgerFils(n);
const rule = (i: number): PostingRule => ({ id: BILL_RULE_DEFS[i]!.ruleId,
  version: 1, event: BILL_RULE_DEFS[i]!.event,
  series: BILL_RULE_DEFS[i]!.series, effectiveFrom: "2026-01-01",
  lines: BILL_RULE_DEFS[i]!.lines });

const line = (over: Partial<BillLine> = {}): BillLine => ({
  description: "Licence", quantity: "1", unitPrice: L(100_000n),
  net: L(100_000n), vat: L(5_000n), accountCode: "6120", taxCode: "SR",
  treatment: "standard", ...over });

const bill = (over: Partial<BillDraft> = {}): BillDraft => ({
  kind: "bill", supplier: { name: "Acme Software LLC",
    address: "Dubai", trn: "100123456700003" },
  number: "INV-1", issueDate: "2026-11-02", supplyDate: "2026-11-02",
  dueDate: "2026-12-02", currency: "AED", exchangeRate: null,
  lines: [line()], stated: { net: L(100_000n), vat: L(5_000n),
    gross: L(105_000n) }, ...over });

describe("bill posting rules (pure)", () => {
  it("a bill balances: coded net and VAT held, payable is the gross",
    () => {
      const e = billEvent(bill({ lines: [line(), line({ net: L(40_000n),
        vat: L(0n), accountCode: "6410", taxCode: "ZR",
        treatment: "zero-rated" })] }));
      const r = evaluateRule(rule(0), e);
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.total).toBe(L(145_000n));
      const exp = r.lines.find((l) => l.accountCode === "6120")!;
      expect(exp).toMatchObject({ debit: 100_000n, taxCode: "SR",
        vatAmount: 5_000n });
      expect(r.lines.find((l) => l.accountCode === "1415")!.debit)
        .toBe(5_000n);
      expect(r.lines.find((l) => l.accountCode === "2010")!.credit)
        .toBe(145_000n);
    });
  it("a small group is not rolled up (no headcount on a bill)", () => {
    const r = evaluateRule(rule(0), billEvent(bill()));
    expect(r.ok && r.lines.some((l) => l.accountCode === "6120")).toBe(true);
  });
  it("a credit note flips the sides", () => {
    const r = evaluateRule(rule(1), billEvent(bill({ kind: "credit-note" })));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.lines.find((l) => l.accountCode === "2010")!.debit)
      .toBe(105_000n);
    expect(r.lines.find((l) => l.accountCode === "6120")!.credit)
      .toBe(100_000n);
  });
  it("both rules pass their dry run; a pay account on 2010 fails", () => {
    const ok = new Map([["1415", { class: "normal", active: true }],
      ["2010", { class: "normal", active: true }]]);
    for (const i of [0, 1]) {
      expect(dryRun(rule(i), ok, SAMPLE_BILLS[rule(i).event as "bill"]))
        .toEqual([]);
    }
    const bad = new Map(ok).set("2010", { class: "pay-confidential",
      active: true });
    expect(dryRun(rule(0), bad, SAMPLE_BILLS.bill).map((i) => i.code))
      .toContain("BILL_ON_PAY_ACCOUNT");
  });
  it("a pay term on a bill rule, or a bill term on a pay rule, is bad",
    () => {
      const wrong: PostingRule = { ...rule(0), lines: [
        { account: "5010", side: "debit", term: "earnings.basic",
          dimension: "none" },
        { account: "2010", side: "credit", term: "bill.gross",
          dimension: "none" }] };
      const r = evaluateRule(wrong, billEvent(bill()));
      expect(r).toMatchObject({ ok: false, code: "BAD_RULE" });
    });
  it("an uncoded line cannot become an event", () => {
    expect(() => billEvent(bill({ lines: [line({ accountCode: null })] })))
      .toThrow(/no account/);
  });
});

describe("bill checks", () => {
  const codes = (d: BillDraft) => checkBill(d).findings.map((f) => f.code);
  it("a consistent bill has no error", () => {
    const c = checkBill(bill());
    expect(submittable(c)).toBe(true);
    expect(c.recipientNotChecked).toBe(true);
    expect(c.status).toBe("proposed");
  });
  it("lines against totals and gross against net plus VAT", () => {
    expect(codes(bill({ stated: { net: L(90_000n), vat: L(5_000n),
      gross: L(95_000n) } }))).toContain("LINES_NOT_TOTAL");
    expect(codes(bill({ stated: { net: L(100_000n), vat: L(5_000n),
      gross: L(106_000n) } }))).toContain("GROSS_NOT_NET_PLUS_VAT");
    expect(submittable(checkBill(bill({ lines: [] })))).toBe(false);
  });
  it("VAT off the pack rate is an error unless a reason is given, VAT on "
    + "a zero line an error", () => {
      const off = bill({ lines: [line({ vat: L(7_000n) })],
        stated: { net: L(100_000n), vat: L(7_000n), gross: L(107_000n) } });
      expect(checkBill(off).findings).toContainEqual(expect.objectContaining(
        { code: "VAT_OFF_RATE", severity: "error" }));
      expect(submittable(checkBill(off))).toBe(false);
      expect(checkBill(off, { reason: true }).findings).toContainEqual(
        expect.objectContaining({ code: "VAT_OFF_RATE",
          severity: "warning" }));
      expect(submittable(checkBill(off, { reason: true }))).toBe(true);
      const zero = bill({ lines: [line({ treatment: "zero-rated",
        taxCode: "ZR" })] });
      expect(checkBill(zero).findings).toContainEqual(expect.objectContaining(
        { code: "VAT_ON_NON_STANDARD", severity: "error" }));
    });
  it("typed VAT must follow net and rate: a property", () => {
    // The pack allows one fil of rounding (vatMismatchToleranceFils), so
    // a difference must be two fils or more to be off the rate.
    fc.assert(fc.property(fc.integer({ min: 1, max: 100_000_000 }),
      fc.integer({ min: 2, max: 5_000_000 }), (k, bump) => {
        const net = BigInt(k) * 20n;
        const vat = net / 20n;
        const mk = (v: bigint) => bill({ lines: [line({ net: L(net),
          vat: L(v) })], stated: { net: L(net), vat: L(v),
          gross: L(net + v) } });
        expect(submittable(checkBill(mk(vat)))).toBe(true);
        const wrong = mk(vat + BigInt(bump));
        expect(submittable(checkBill(wrong))).toBe(false);
        expect(submittable(checkBill(wrong, { reason: true }))).toBe(true);
      }));
  });
  it("a line whose tax is not decided is an error, however it is coded",
    () => {
      const und = bill({ lines: [line({ treatment: "undetermined",
        taxCode: "UND", vat: L(0n) })], stated: { net: L(100_000n),
        vat: L(0n), gross: L(100_000n) } });
      expect(checkBill(und).findings).toContainEqual({
        code: "TAX_NOT_DECIDED", severity: "error",
        path: "lines[0].taxCode" });
      expect(submittable(checkBill(und, { reason: true }))).toBe(false);
      const code = bill({ lines: [line({ taxCode: "UND" })] });
      expect(codes(code)).toContain("TAX_NOT_DECIDED");
    });
  it("an undetermined treatment is never checked or inferred", () => {
    const d = bill({ lines: [line({ treatment: "undetermined",
      taxCode: "UND", vat: L(1_234n) })], stated: { net: L(100_000n),
      vat: L(1_234n), gross: L(101_234n) } });
    expect(codes(d)).not.toContain("VAT_OFF_RATE");
  });
  it("a TRN of the wrong shape, an overseas bill without a rate", () => {
    expect(codes(bill({ supplier: { name: "A", address: "x",
      trn: "12345" } }))).toContain("TRN_SHAPE");
    expect(codes(bill({ currency: "USD" }))).toContain(
      "FOREIGN_RATE_MISSING");
    expect(codes(bill({ currency: "USD", exchangeRate: "3.6725" })))
      .not.toContain("FOREIGN_RATE_MISSING");
  });
  it("missing particulars are named with their clause", () => {
    const c = checkBill(bill({ number: null,
      supplier: { name: null, address: null, trn: null } }));
    const where = c.findings.filter((f) => f.code === "PARTICULARS_MISSING")
      .map((f) => f.path).join(" ");
    expect(where).toContain("number (ER 59(1)(d))");
    expect(where).toContain("supplier.trn");
    expect(c.unverified.map((u) => u.code)).toContain(
      "TEXT_VERSION_ER59_60");
  });
  it("reverse charge and an unreadable field are errors", () => {
    const rc = bill({ lines: [line({ treatment: "reverse-charge" })] });
    expect(codes(rc)).toContain("REVERSE_CHARGE_NOT_BUILT");
    expect(submittable(checkBill(rc))).toBe(false);
    const un = bill({ unreadFields: ["stated.total"] });
    expect(codes(un)).toContain("UNREADABLE_FIELD");
    expect(draftFromReading(readInvoiceXml(
      "<Invoice><LegalMonetaryTotal><TaxInclusiveAmount>1,0"
      + "</TaxInclusiveAmount></LegalMonetaryTotal></Invoice>"))
      .unreadFields).toEqual(["stated.gross"]);
  });
  it("an uncoded line is a warning (it cannot post), not an error", () => {
    const c = checkBill(bill({ lines: [line({ accountCode: null })] }));
    expect(c.findings).toContainEqual({ code: "UNCODED_LINE",
      severity: "warning", path: "lines[0].accountCode" });
  });
});

describe("duplicates", () => {
  const base = { id: "b2", supplierId: "s1", number: "INV-1",
    total: 105_000n, issueDate: "2026-11-02", fileSha256: "a".repeat(64) };
  const old = { ...base, id: "b1" };
  it("same file, same number and total, and near", () => {
    expect(findDuplicates(base, [old]).map((d) => d.kind)).toEqual(
      ["same-file", "same-number"]);
    expect(findDuplicates({ ...base, number: "X", fileSha256: null },
      [{ ...old, number: "Y", issueDate: "2026-11-10" }])
      .map((d) => d.kind)).toEqual(["near"]);
  });
  it("spelling of the number does not hide a duplicate", () => {
    expect(findDuplicates({ ...base, number: "inv 1", fileSha256: null },
      [old]).map((d) => d.kind)).toEqual(["same-number"]);
  });
  it("another supplier, another total, or itself is no duplicate", () => {
    expect(findDuplicates({ ...base, fileSha256: null },
      [{ ...old, supplierId: "s2" }])).toEqual([]);
    expect(findDuplicates({ ...base, fileSha256: null, total: 1n },
      [old])).toEqual([]);
    expect(findDuplicates(base, [base])).toEqual([]);
  });
  it("a draft is the same file, but not a bill to match by number", () => {
    const draft = { ...old, committed: false };
    expect(findDuplicates(base, [draft]).map((d) => d.kind)).toEqual(
      ["same-file"]);
    expect(findDuplicates({ ...base, fileSha256: null }, [draft]))
      .toEqual([]);
  });
  it("the same file under another supplier is still the same file", () => {
    expect(findDuplicates(base, [{ ...old, supplierId: "s2" }])
      .map((d) => d.kind)).toEqual(["same-file"]);
  });
});

describe("three-way match", () => {
  const order = { reference: "PO-1", lines: [{ key: "a", quantity: 10n,
    unitPrice: 500n }] };
  const got = [{ key: "a", quantity: 6n, unitPrice: 0n }];
  it("no order on file is its own answer, never a pass", () => {
    expect(threeWayMatch([{ key: "a", quantity: 1n, unitPrice: 500n }],
      null, null)).toEqual({ status: "no-order-on-file" });
    expect(threeWayMatch([], order, null)).toEqual(
      { status: "no-receipt-on-file" });
  });
  it("matched, over received, price differs, not ordered", () => {
    expect(threeWayMatch([{ key: "a", quantity: 6n, unitPrice: 500n }],
      order, got)).toEqual({ status: "matched" });
    expect(threeWayMatch([{ key: "a", quantity: 7n, unitPrice: 500n }],
      order, got)).toMatchObject({ differences: [
      { key: "a", code: "OVER_RECEIVED" }] });
    expect(threeWayMatch([{ key: "a", quantity: 6n, unitPrice: 450n }],
      order, got)).toMatchObject({ differences: [
      { key: "a", code: "PRICE_DIFFERS" }] });
    expect(threeWayMatch([{ key: "z", quantity: 1n, unitPrice: 1n }],
      order, got)).toMatchObject({ differences: [
      { key: "z", code: "NOT_ORDERED" }] });
  });
});

const XML = `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:example:invoice" xmlns:cbc="urn:example:cbc">
  <cbc:ID>INV-77</cbc:ID>
  <cbc:IssueDate>2026-11-03</cbc:IssueDate>
  <cbc:DueDate>2026-12-03</cbc:DueDate>
  <cbc:DocumentCurrencyCode>AED</cbc:DocumentCurrencyCode>
  <AccountingSupplierParty><Party>
    <PartyLegalEntity>
      <RegistrationName>Gulf Cloud &amp; Co</RegistrationName>
    </PartyLegalEntity>
    <PartyTaxScheme><CompanyID>100123456700003</CompanyID></PartyTaxScheme>
  </Party></AccountingSupplierParty>
  <LegalMonetaryTotal>
    <TaxExclusiveAmount currencyID="AED">200.00</TaxExclusiveAmount>
    <TaxInclusiveAmount>210.00</TaxInclusiveAmount>
  </LegalMonetaryTotal>
  <TaxTotal><TaxAmount>10.00</TaxAmount></TaxTotal>
  <InvoiceLine><ID>1</ID><InvoicedQuantity>2</InvoicedQuantity>
    <LineExtensionAmount>200.00</LineExtensionAmount>
    <TaxTotal><TaxAmount>10.00</TaxAmount></TaxTotal>
    <Item><Name>Hosting</Name></Item>
    <Price><PriceAmount>100.00</PriceAmount></Price>
  </InvoiceLine>
</Invoice>`;

describe("inbound XML (unverified transcription)", () => {
  it("reads fields at confidence 1, source xml, never validated", () => {
    const r = readInvoiceXml(XML);
    expect(r.status).toBe("unvalidated");
    expect(r.unverified.map((u) => u.code)).toEqual(
      ["EINVOICE_FIELD_LIST_NOT_APPLIED"]);
    expect(r.dictionaryVersion).toBe("unverified-ubl-like-1");
    expect(r.supplier.find((f) => f.name === "name")).toMatchObject(
      { value: "Gulf Cloud & Co", confidence: 1, source: "xml" });
    expect([...r.head, ...r.supplier, ...r.totals].every(
      (f) => f.confidence === 1 && f.source === "xml")).toBe(true);
    expect(r.absent).toContain("supplier.address");
  });
  it("the draft has no treatment and no account; a person decides", () => {
    const d = draftFromReading(readInvoiceXml(XML));
    expect(d.lines[0]).toMatchObject({ taxCode: "UND",
      treatment: "undetermined", accountCode: null, net: 20_000n,
      vat: 1_000n });
    expect(d.stated).toEqual({ net: 20_000n, vat: 1_000n, gross: 21_000n });
    expect(d.number).toBe("INV-77");
  });
  it("a credit note reads its credited quantity", () => {
    const x = XML.replace(/InvoicedQuantity/g, "CreditedQuantity")
      .replace(/Invoice/g, "CreditNote");
    const r = readInvoiceXml(x);
    expect(r.kind).toBe("credit-note");
    expect(r.lines[0]!.fields.find((f) => f.name === "quantity")!.value)
      .toBe("2");
    expect(r.absent).not.toContain("lines[0].quantity");
  });
  it("refuses a doctype, an entity, a processing instruction", () => {
    const xxe = `<?xml version="1.0"?><!DOCTYPE d [<!ENTITY x SYSTEM `
      + `"file:///etc/passwd">]><Invoice><ID>&x;</ID></Invoice>`;
    expect(() => readInvoiceXml(xxe)).toThrow(/declaration or entity/);
    const bomb = `<Invoice><ID>&lol9;</ID></Invoice>`;
    expect(() => readInvoiceXml(bomb)).toThrow(/Unknown entity/);
    expect(() => readInvoiceXml(`<Invoice><?php x ?></Invoice>`))
      .toThrow(/Processing/);
  });
  it("refuses what is too big, too deep, or not an invoice", () => {
    expect(() => parseXmlStrict("<a>" + "x".repeat(1_000_001) + "</a>"))
      .toThrow(/too large/);
    const deep = "<a>".repeat(30) + "</a>".repeat(30);
    expect(() => parseXmlStrict(deep)).toThrow(/nested/);
    expect(() => readInvoiceXml("<Order/>")).toThrow(/not an invoice/);
    expect(() => parseXmlStrict("<a><b></a>")).toThrow();
    expect(() => parseXmlStrict("<a/><b/>")).toThrow(/One root/);
  });
  it("numeric references decode, a bad one is refused", () => {
    expect(parseXmlStrict("<a>&#65;&#x42;</a>").text).toBe("AB");
    expect(() => parseXmlStrict("<a>&#0;</a>")).toThrow();
    expect(() => parseXmlStrict("<a>&#xD800;</a>")).toThrow();
  });
});
