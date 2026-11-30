/** Messages for Other payment refusals (LEDGER 24ba). */
export const otherPayErrors = {
  OTHER_PAY_NOT_DRAFT: "This payment has been decided or voided " +
    "already.",
  OTHER_PAY_NOT_SIGNED_OFF: "This payment is not signed off yet.",
  OTHER_PAY_ALREADY_PAID: "A payment record exists for this payment.",
  OTHER_PAY_NOT_PAID: "A statement line is matched to a payment that " +
    "has been paid.",
  OTHER_PAY_ALREADY_MATCHED: "This payment is matched to a statement " +
    "line already.",
  OTHER_PAY_RUN_NOT_APPROVED: "A rectification names a pay run that " +
    "has been signed off.",
  OTHER_PAY_RUN_NOT_ISSUED: "A returned line needs the run's issued " +
    "{salaryFile}.",
  OTHER_PAY_LINE_TAKEN: "A rectification for that returned line " +
    "exists already.",
  OTHER_PAY_LINE_AMOUNT: "A returned line is paid for its own amount.",
  OTHER_PAY_STATEMENT_MISMATCH: "The statement line does not match " +
    "this payment.",
  OTHER_PAY_RATE_INVALID: "The exchange rate is not valid.",
};
