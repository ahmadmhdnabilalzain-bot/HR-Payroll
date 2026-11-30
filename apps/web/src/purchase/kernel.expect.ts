/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "purchase.requisitions", "purchase.rfq", "purchase.orders",
    "purchase.receipts", "purchase.bills", "purchase.commitments",
    "purchase.performance", "purchase.settings",
  ],
  sections: [
    "purchase",
  ],
  reducers: [
    "pur-req-save", "pur-req-delete", "pur-req-submit", "pur-req-takeback",
    "pur-req-decide", "pur-req-undo", "pur-rfq-save", "pur-rfq-quote",
    "pur-rfq-award", "pur-rfq-unaward", "pur-rfq-cancel", "pur-po-save",
    "pur-po-delete", "pur-po-submit", "pur-po-takeback", "pur-po-decide",
    "pur-po-undo", "pur-po-send", "pur-po-unsend", "pur-po-revise",
    "pur-po-close", "pur-po-reopen", "pur-po-cancel", "pur-set-tolerances",
    "pur-set-routes", "pur-set-reset", "pur-gr-receive", "pur-gr-undo",
    "pur-inv-save", "pur-inv-delete", "pur-inv-handoff",
  ],
  stateKeys: [
    "purchase",
  ],
  slices: 1,
};
