/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "sales.customers", "sales.quotes", "sales.invoices", "sales.receipts",
    "sales.aging",
  ],
  sections: [
    "sales",
  ],
  reducers: [
    "sal-customer-add", "sal-customer-edit", "sal-quote-save",
    "sal-quote-send", "sal-quote-decide", "sal-quote-convert", "sal-inv-save",
    "sal-inv-submit", "sal-inv-takeback", "sal-inv-decide", "sal-inv-undo",
    "sal-inv-void", "sal-cn-decide", "sal-void-undo", "sal-rcpt-add",
    "sal-rcpt-undo",
    "sal-stmt-add",
  ],
  stateKeys: [
    "sales",
  ],
  slices: 1,
};
