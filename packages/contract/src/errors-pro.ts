/**
 * PRO share portal codes (LEDGER 24ae item 7), merged into
 * ERROR_STATUS. PRO_LINK_INVALID: the link is malformed or unknown
 * (one answer for both, so a guess learns nothing). PRO_LINK_EXPIRED
 * and PRO_LINK_REVOKED: the link was real; the PRO asks HR for a new
 * one. PRO_LINK_SCOPE: the link does not allow this step (a quotation
 * sent on an invoice link, or the other way round). PRO_CASE_CLOSED:
 * nothing more is taken on a closed case. PRO_QUOTATION_REQUIRED: an
 * invoice link needs a quotation first. PRO_CASE_NOT_READY: closing
 * needs the invoice and the payment on record.
 */
export const PRO_ERROR_STATUS = {
  PRO_LINK_INVALID: 404,
  PRO_LINK_EXPIRED: 410,
  PRO_LINK_REVOKED: 410,
  PRO_LINK_SCOPE: 403,
  PRO_CASE_CLOSED: 409,
  PRO_QUOTATION_REQUIRED: 409,
  PRO_CASE_NOT_READY: 409,
} as const;
