/**
 * Messages for the payables gap codes and for the month-end blocked
 * reasons (`BLOCKED_<code>`, see BLOCKED_REASON_CODES in the contract).
 */
export const gapErrors = {
  SUPPLIER_IBAN_INVALID: "This IBAN is not valid: a UAE IBAN has 23 " +
    "characters and its check digits must be right. Check it against " +
    "the supplier's bank letter.",
  FIELD_REVIEW_BILL_FINAL: "This bill has been decided, so its fields " +
    "can no longer be marked.",
  BLOCKED_MONTH_END_OUT_OF_ORDER: "A later month has already been " +
    "booked. Month ends go in order.",
  BLOCKED_ACCRUAL_METHOD_NOT_SET: "The accrual method has not been " +
    "chosen yet.",
  BLOCKED_ACTUARIAL_FIGURE_MISSING: "The method needs the auditor's " +
    "figure, and none was given.",
  BLOCKED_NO_RULE: "No posting rule is in force for this item.",
  BLOCKED_RULE_REFUSED: "The posting rule in force cannot be applied to " +
    "this item. Ask the person who manages the rules.",
  BLOCKED_ACCOUNT_NOT_OPEN: "A ledger account this item posts to is not " +
    "open.",
  BLOCKED_PERIOD_CLOSED: "The period is closed.",
  BLOCKED_PERIOD_SOFT_CLOSED: "The period is soft-closed: only a " +
    "close-period holder can book into it.",
  BLOCKED_NO_OPEN_PERIOD: "No period is open to book into.",
  BLOCKED_POSTING_REFUSED: "The ledger refused to place this item.",
};
