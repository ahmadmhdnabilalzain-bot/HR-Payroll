const ID = "7b1e0f84-0000-4000-8000-000000000a21";
const AT = "2026-11-30T08:00:00.000Z";

const group = {
  code: "travel", name: "Travel", nameAr: "السفر", account: null,
  setBy: null, setAt: null,
  categories: [{ code: "flights", name: "Flights", nameAr: "رحلات الطيران",
    defaultAccount: "6610", account: "6610" }],
};

/** One valid example per expense-in-ledger response schema. */
export const LEDGER_EXPENSE_EXAMPLES: Record<string, unknown> = {
  ExpenseGroupRead: { ...group, account: "6610", setBy: ID, setAt: AT },
  ExpenseGroupList: { items: [group] },
  ClaimLedgerList: { items: [{ claimId: ID, state: "posted",
    entryDate: "2026-11-30", journalId: ID, fileId: null, repaidOn: null,
    matchedLine: null, matchedOn: null }] },
};
