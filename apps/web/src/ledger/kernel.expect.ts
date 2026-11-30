/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "ledger.journals", "ledger.chart", "ledger.trial", "ledger.matrix",
    "ledger.periods", "ledger.expense-map",
  ],
  sections: [
    "ledger",
  ],
  reducers: [
    "ledger-log",
  ],
  stateKeys: [
    "ledgerLog", "nextLedger",
  ],
  slices: 1,
};
