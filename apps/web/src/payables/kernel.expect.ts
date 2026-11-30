/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "payables.suppliers", "payables.bills", "payables.payments",
    "payables.statement",
  ],
  sections: [
    "payables",
  ],
  reducers: [
    "pay-supplier-add", "pay-supplier-edit", "pay-acct-request",
    "pay-acct-decide", "pay-acct-undo", "pay-bill-save", "pay-bill-submit",
    "pay-bill-takeback", "pay-bill-decide", "pay-bill-undo",
    "pay-batch-create", "pay-batch-decide", "pay-batch-undo",
    "pay-batch-paid", "pay-stmt-add",
  ],
  stateKeys: [
    "payables",
  ],
  slices: 1,
};
