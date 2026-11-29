import { deepFreeze } from "../freeze";
import type { RuleParam, RuleSource, RuleStatus } from "../rules/types";
import type { RulePack } from "../rules/types";

/**
 * ae-vat-ledger: the parameters of the ledger VAT engine that the
 * older ae-vat pack does not hold. A separate pack, so the pinned
 * ae-vat rows stay as they are. Statutory values live here, never in
 * the functions. The standard rate and the rounding mode stay in
 * ae-vat; `rates.ts` reads them from there.
 */
const UAE = "https://uaelegislation.gov.ae/en/legislations/";
const DL: RuleSource = { url: UAE + "1227/download",
  note: "Federal Decree-Law 8 of 2017 (VAT), portal consolidation; " +
    "unofficial English, the Arabic text prevails" };
const ER_PDF: RuleSource = { url: UAE + "1226/download",
  note: "Cabinet Resolution 52 of 2017 (VAT Executive Regulation), " +
    "English PDF, an older consolidation than the portal text" };
const ER_AR: RuleSource = { url: UAE + "1226/modifications",
  note: "VAT Executive Regulation, amendments page of 1 Sep 2026, " +
    "Arabic, read in my translation; commencement not confirmed" };
const FTA_ANNOTATION: RuleSource = {
  url: "https://tax.gov.ae/datafolder/Files/Legislation/2026/" +
    "Law-No-8-of-2017-and-its-amendments--09-2026.pdf",
  note: "FTA consolidated English text, footnote on the first tax year " +
    "commencing after 1 Oct 2027; unofficial, Gazette text not seen" };
const CONV: RuleSource = { url: "https://tax.gov.ae",
  note: "Engine convention, not law" };

function param(value: RuleParam["value"], status: RuleStatus,
  source: RuleSource | null): RuleParam {
  return { value, status, source };
}

const AE_VAT_LEDGER: RulePack = {
  id: "ae-vat-ledger",
  version: "2026-11-29",
  effectiveFrom: "2018-01-01",
  effectiveTo: null,
  params: {
    // DL 67(1): "within (14) fourteen days" of the date of supply.
    invoiceIssueDays: param(14, "official", DL),
    // ER 59(6), 59(13)(b): summary invoice, days after the month end.
    summaryInvoiceDaysAfterMonthEnd: param(14, "official", ER_PDF),
    // ER 59(5): simplified invoice if consideration does not exceed
    // AED 10,000 and the recipient is a registrant.
    simplifiedInvoiceLimitFils: param(1000000, "official", ER_PDF),
    // DL 64: "more than six (6) months following the date of supply".
    badDebtMonths: param(6, "official", DL),
    // ER 55(11): actual-use difference above AED 250,000 in a year.
    actualUseThresholdFils: param(25000000, "secondary", ER_AR),
    // ER 55(7) value-of-supplies text: first tax year commencing
    // after this date.
    valueOfSuppliesAfter: param("2027-10-01", "secondary",
      FTA_ANNOTATION),
    // Nearest whole number (ER 55(7)(c)); how a half settles: silent.
    percentRounding: param("HALF_UP", "convention", CONV),
    // ER 54(3): NOT FOUND, no value, no default (register SP03).
    cashPaymentLimitFils: param(null, "unsourced", null),
  },
};

export const VAT_LEDGER_PACKS: readonly RulePack[] =
  deepFreeze([AE_VAT_LEDGER]);
