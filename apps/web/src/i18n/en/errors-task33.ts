/** Messages for the exit signature, PRO portal and expense ledger codes. */
export const task33Errors = {
  EXPENSE_GROUP_ACCOUNT: "That account cannot take this group of " +
    "expenses. Pick an open expense account.",
  CLAIM_LINE_AMOUNT: "A line of this claim has an amount the ledger " +
    "cannot post. Check the line amounts.",
  SETTLEMENT_NOT_SIGNED: "The settlement document has not been signed " +
    "yet, so the visa cancellation and the close wait.",
  SIGNATURE_NOT_ALLOWED: "You cannot record this kind of signature.",
  PRO_LINK_INVALID: "This link is not valid.",
  PRO_LINK_EXPIRED: "This link has expired. Ask HR for a new one.",
  PRO_LINK_REVOKED: "This link was withdrawn. Ask HR for a new one.",
  PRO_LINK_SCOPE: "This link does not allow that step.",
  PRO_CASE_CLOSED: "This case is closed and takes nothing more.",
  PRO_QUOTATION_REQUIRED: "A quotation is needed before an invoice.",
  PRO_CASE_NOT_READY: "This case cannot be closed yet.",
};
