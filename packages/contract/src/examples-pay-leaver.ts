const EMP = "7b1e0f84-0000-4000-8000-000000000e01";
const RUN = "7b1e0f84-0000-4000-8000-000000000b01";
const DED = "7b1e0f84-0000-4000-8000-000000000d01";
const USER = "7b1e0f84-0000-4000-8000-000000000f01";
const AT = "2026-11-30T08:00:00.000Z";

const loan = { deductionId: DED, employeeId: EMP, ref: "LN-2041",
  status: "open", principal: "9600.00", instalment: "600.00",
  taken: "1200.00", balance: "8400.00",
  history: [{ payRunId: RUN, year: 2026, month: 10, taken: "600.00",
    balanceAfter: "9000.00" }] };

/** One valid example per leaver response schema. */
export const PAY_LEAVER_EXAMPLES: Readonly<Record<string, unknown>> = {
  PayLeaverSettings: { settlementInFile: false, version: 1, setBy: USER,
    setAt: AT },
  PayLoanBalance: loan,
  PayLoanBalanceList: { items: [loan] },
  PayRunLeaverSettlements: { settlementInFile: false, items: [{
    employeeId: EMP, employeeName: "Example Leaver", status: "computed",
    gratuity: "10000.00", leavePay: "2000.00", total: "12000.00",
    loanBalanceOwed: "1000.00", deductionsOwed: "0.00", net: "11000.00",
    unrecovered: "0.00", inFile: false, heldReason: "not-in-file-setting",
  }], fileTotal: "0.00", heldTotal: "0.00" },
};
