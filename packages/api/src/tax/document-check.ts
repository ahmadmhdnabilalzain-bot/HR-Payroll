import type {
  DocumentFinding,
  TaxCategory,
  VatDocumentInput,
} from "@payroll/contract";
import { checkDocumentVat, parseAed } from "@payroll/engine";

/** Product wording for each finding; a warning, never a decision. */
export const FINDING_TEXT: Record<DocumentFinding["code"], string> = {
  VAT_NOT_AT_STANDARD_RATE: "VAT differs from the standard rate on the " +
    "net amount; check the figures",
  VAT_WITHOUT_TRN: "VAT is entered but the counterparty has no TRN",
  COUNTERPARTY_TRN_IS_OWN: "The counterparty TRN is your own TRN",
  FOREIGN_CURRENCY: "Entered in AED from another currency; the rate is " +
    "kept as information only",
  SOURCE_NO_LONGER_APPROVED: "The expense claim behind this document is " +
    "no longer approved",
  SIMPLIFIED_INVOICE: "Check the simplified invoice conditions",
  BEFORE_FIRST_PERIOD: "Dated before your first VAT period, so no " +
    "return in the product holds it",
};

export const finding = (code: DocumentFinding["code"])
  : DocumentFinding => ({ code, severity: "warning",
  message: FINDING_TEXT[code] });

type Checked = VatDocumentInput & { taxDate: string };

function categoryProblems(d: Checked, c: TaxCategory): string[] {
  return [
    ...(c.status === "retired" ? ["CATEGORY_RETIRED"] : []),
    ...(c.direction !== "both" && c.direction !== d.direction
      ? ["CATEGORY_DIRECTION_MISMATCH"] : []),
    ...(d.direction === "sale" && c.treatment === "standard" &&
      d.emirate === null ? ["EMIRATE_REQUIRED"] : []),
  ];
}

function otherFindings(d: Checked, ownTrn: string,
  firstPeriodStart: string | null): DocumentFinding[] {
  const codes: DocumentFinding["code"][] = [
    ...(firstPeriodStart !== null && d.taxDate < firstPeriodStart
      ? ["BEFORE_FIRST_PERIOD" as const] : []),
    ...(parseAed(d.vat) > 0n && d.counterpartyTrn === null
      ? ["VAT_WITHOUT_TRN" as const] : []),
    ...(d.counterpartyTrn === ownTrn
      ? ["COUNTERPARTY_TRN_IS_OWN" as const] : []),
    ...(d.originalCurrency !== undefined && d.originalCurrency !== "AED"
      ? ["FOREIGN_CURRENCY" as const] : []),
    ...(d.kind === "simplified-invoice"
      ? ["SIMPLIFIED_INVOICE" as const] : []),
  ];
  return codes.map(finding);
}

/**
 * Pure checks of one document against its category: problems refuse
 * the document (422), findings are saved with it as warnings.
 */
export function checkVatDocument(d: Checked, category: TaxCategory,
  ownTrn: string, firstPeriodStart: string | null = null)
  : { problems: string[]; findings: DocumentFinding[] } {
  const problems = categoryProblems(d, category);
  const findings: DocumentFinding[] = [];
  const vat = checkDocumentVat({ treatment: category.treatment,
    net: parseAed(d.net), vat: parseAed(d.vat) }, d.taxDate);
  for (const f of vat) {
    if (f.severity === "error") problems.push(f.code);
    else findings.push(finding("VAT_NOT_AT_STANDARD_RATE"));
  }
  return { problems, findings: [...findings,
    ...otherFindings(d, ownTrn, firstPeriodStart)] };
}
