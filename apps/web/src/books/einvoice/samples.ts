/**
 * Labelled demo files for the import page: fictional, in the common
 * invoice element shape the reader follows. They are examples to try,
 * not copies of any real document.
 */
const party = (tag: string, name: string, trn: string, street: string) =>
  `  <${tag}><Party>\n` +
  `    <PartyLegalEntity><RegistrationName>${name}</RegistrationName>` +
  "</PartyLegalEntity>\n" +
  `    <PartyTaxScheme><CompanyID>${trn}</CompanyID></PartyTaxScheme>\n` +
  `    <PostalAddress><StreetName>${street}</StreetName></PostalAddress>\n` +
  `  </Party></${tag}>\n`;

const line = (n: number, name: string, qty: string, price: string,
  net: string, vat: string) =>
  `  <InvoiceLine><ID>${n}</ID><InvoicedQuantity>${qty}` +
  `</InvoicedQuantity>\n` +
  `    <LineExtensionAmount>${net}</LineExtensionAmount>\n` +
  `    <TaxTotal><TaxAmount>${vat}</TaxAmount></TaxTotal>\n` +
  `    <Item><Name>${name}</Name></Item>\n` +
  `    <Price><PriceAmount>${price}</PriceAmount></Price></InvoiceLine>\n`;

function build(o: { supplier: string; trn: string; street: string;
  number: string; currency: string; net: string; vat: string;
  gross: string }): string {
  return "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<Invoice>\n" +
    `  <ID>${o.number}</ID>\n  <IssueDate>2026-10-20</IssueDate>\n` +
    "  <DueDate>2026-11-19</DueDate>\n" +
    "  <InvoiceTypeCode>380</InvoiceTypeCode>\n" +
    `  <DocumentCurrencyCode>${o.currency}</DocumentCurrencyCode>\n` +
    party("AccountingSupplierParty", o.supplier, o.trn, o.street) +
    party("AccountingCustomerParty", "Demo Buyer LLC", "100999888700003",
      "Demo Street 1") +
    `  <TaxTotal><TaxAmount>${o.vat}</TaxAmount></TaxTotal>\n` +
    "  <LegalMonetaryTotal>\n" +
    `    <TaxExclusiveAmount>${o.net}</TaxExclusiveAmount>\n` +
    `    <TaxInclusiveAmount>${o.gross}</TaxInclusiveAmount>\n` +
    "  </LegalMonetaryTotal>\n" +
    line(1, "Annual software licence", "1", "1000.00", "1000.00",
      "50.00") +
    line(2, "Training course for two staff", "2", "250.00", "500.00",
      "25.00") +
    "</Invoice>\n";
}

/** A known supplier (its TRN is on file in the demo), totals tie. */
export const DEMO_FILE = build({ supplier: "Gulf Peak Technology " +
  "Trading LLC", trn: "100234567800003",
street: "Office 1204, Business Tower, Khalifa Street",
number: "GP-DEMO-2041", currency: "AED", net: "1500.00", vat: "75.00",
gross: "1575.00" });

/** A supplier not on file: it is offered as a new supplier draft. */
export const DEMO_FILE_NEW = build({ supplier: "Oasis Print Works LLC",
  trn: "100311122200003", street: "Unit 9, Print Row, Mussafah",
  number: "OPW-DEMO-77", currency: "AED", net: "1500.00", vat: "75.00",
  gross: "1575.00" });

export const DEMO_NAME = "demo-invoice-file.xml";
export const DEMO_NAME_NEW = "demo-invoice-file-new-supplier.xml";
