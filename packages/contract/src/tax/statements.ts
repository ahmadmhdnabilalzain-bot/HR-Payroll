/**
 * Plan 12 statements, exact texts. Every VAT, corporate tax and
 * e-invoicing response carries `TAX_NOT_ADVICE` plus its own one.
 */
export const TAX_NOT_ADVICE =
  "Figures are worked from what your company entered and from rules " +
  "as read by the product team. " +
  "This is not tax advice and not a filing with the Federal Tax " +
  "Authority. Check every figure before you file.";

export const VAT201_LAYOUT_NOTE =
  "Box layout follows the FTA VAT Returns User Guide of August 2021 " +
  "(V4.0). The current EmaraTax form may differ. Check the boxes on " +
  "EmaraTax before you file.";

export const VAT_EXPORT_NOTE =
  "For your records and for typing figures into EmaraTax by hand. No " +
  "FTA upload format was found, so this product does not send returns " +
  "to the FTA.";

export const TRN_FORMAT_NOTE =
  "TRN checked as 15 digits. This format is a product assumption; no " +
  "FTA rule for the format or a check digit was read.";

export const DEC17_NOTE =
  "Conditions as read from FTA Decision No. 17 of 2026 (unofficial " +
  "English translation), in force from 1 October 2026. Your company " +
  "confirms each condition. The product does not decide whether input " +
  "tax may be deducted.";

export const CT_NOTE =
  "Worksheet from accounting figures your company entered. Not a " +
  "corporate tax return. Each rate and relief shows how well it is " +
  "sourced.";

export const EINVOICE_FIELD_NOTE =
  "Working field set. The UAE e-invoicing Data Dictionary and its " +
  "mandatory field list were not read; only IBT-030 and BTAE-15 are " +
  "named in the FTA FAQ. Your accredited service provider checks " +
  "every invoice.";

export const EINVOICE_PROVIDER_NOTE =
  "Invoices are sent and received through your accredited service " +
  "provider. This product is not an accredited service provider and " +
  "does not report to the FTA.";

export const FINE_EXPOSURE_NOTE =
  "Possible fines as read from Cabinet Decision No. 106 of 2025 " +
  "(search extract; entry into force not read). An estimate, not an " +
  "assessment.";
