/**
 * Element paths for reading a received electronic invoice: DATA, not
 * logic, and UNVERIFIED. The UAE data dictionary and the PINT-AE
 * specification were not found (research note 2.2, register Q12), so
 * these paths follow the common UBL invoice shape that Peppol documents
 * use and are a best effort for transcription only. Nothing here lists
 * the mandatory fields; a different dictionary version gets its own
 * map and its own version word, and a new version is a data change.
 */
export interface InvoicePaths {
  /** Names the map; shown with every reading. */
  dictionaryVersion: string;
  /** Always `unverified` for this map. */
  status: "unverified";
  /** Root element local names for a bill and for a credit note. */
  roots: { bill: string; creditNote: string };
  /** Paths from the root, as local element names. */
  head: Readonly<Record<string, readonly string[]>>;
  supplier: Readonly<Record<string, readonly string[]>>;
  buyer: Readonly<Record<string, readonly string[]>>;
  totals: Readonly<Record<string, readonly string[]>>;
  /** The repeating line element, by root, and paths from a line. */
  lineElement: { bill: string; creditNote: string };
  line: Readonly<Record<string, readonly string[]>>;
}

const PARTY = (side: string) => ({
  name: [side, "Party", "PartyLegalEntity", "RegistrationName"],
  trn: [side, "Party", "PartyTaxScheme", "CompanyID"],
  endpoint: [side, "Party", "EndpointID"],
  address: [side, "Party", "PostalAddress", "StreetName"],
  country: [side, "Party", "PostalAddress", "Country",
    "IdentificationCode"],
});

export const UBL_LIKE_PATHS: InvoicePaths = {
  dictionaryVersion: "unverified-ubl-like-1",
  status: "unverified",
  roots: { bill: "Invoice", creditNote: "CreditNote" },
  head: {
    number: ["ID"], issueDate: ["IssueDate"], dueDate: ["DueDate"],
    typeCode: ["InvoiceTypeCode"], currency: ["DocumentCurrencyCode"],
    supplyDate: ["Delivery", "ActualDeliveryDate"],
    orderReference: ["OrderReference", "ID"],
  },
  supplier: PARTY("AccountingSupplierParty"),
  buyer: PARTY("AccountingCustomerParty"),
  totals: {
    net: ["LegalMonetaryTotal", "TaxExclusiveAmount"],
    gross: ["LegalMonetaryTotal", "TaxInclusiveAmount"],
    vat: ["TaxTotal", "TaxAmount"],
  },
  lineElement: { bill: "InvoiceLine", creditNote: "CreditNoteLine" },
  line: {
    id: ["ID"], description: ["Item", "Name"],
    quantity: ["InvoicedQuantity"], quantityCredit: ["CreditedQuantity"],
    unitPrice: ["Price", "PriceAmount"],
    net: ["LineExtensionAmount"], vat: ["TaxTotal", "TaxAmount"],
  },
};
