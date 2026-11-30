const ID = "7b1e0f84-0000-4000-8000-000000000d01";
const RUN = "7b1e0f84-0000-4000-8000-000000000d02";
const EMP = "7b1e0f84-0000-4000-8000-000000000d03";
const USER = "7b1e0f84-0000-4000-8000-000000000d04";
const AT = "2026-11-30T08:00:00.000Z";

const payment = {
  id: ID, notAPayroll: true, label: "Not a payroll", type: "bonus",
  employeeId: EMP, amount: "2500.00", currency: "AED", foreign: null,
  reason: "Project bonus", rectification: null, status: "draft",
  preparedBy: USER, createdAt: AT, signedOffBy: null, signedOffAt: null,
  declined: null, voided: null, payment: null, statementMatch: null,
  approvalChain: { version: 1, next: 2, steps: [
    { position: 1, who: "hr", mfaStepUp: false, signedBy: USER,
      signedAt: AT },
    { position: 2, who: "owner", mfaStepUp: true, signedBy: null,
      signedAt: null }] },
};

const chain = { configured: true, version: 1, steps: [
  { who: "hr", mfaStepUp: false }, { who: "owner", mfaStepUp: true }],
setBy: USER, setAt: AT };

/** One valid example per Other payments schema (LEDGER 24ba). */
export const OTHER_PAY_EXAMPLES: Record<string, unknown> = {
  OtherPayment: payment,
  OtherPaymentList: { items: [payment] },
  OtherPayChain: chain,
  OtherPaymentFileText: "\"Not a payroll. Sample layout. Not confirmed " +
    "by any bank test.\"\r\nreference,type,employee,amount,currency\r\n",
  OtherPaymentCreate: { type: "rectification", employeeId: EMP,
    foreign: { currency: "USD", original: "100.00", rate: "3.67250000" },
    reason: "Line came back from the institution",
    rectification: { payRunId: RUN, kind: "rejected-line",
      returnedLine: 3 } },
  OtherPayDeclineInput: { reason: "Not within the bonus policy" },
  OtherPayPaymentInput: { reference: "STMT-0001234" },
  OtherPayStatementInput: { reference: "STMT-0001234", date: "2026-12-02",
    amount: "2500.00", direction: "debit" },
  OtherPayChainInput: { steps: chain.steps },
};
