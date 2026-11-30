/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "stock.items", "stock.movements", "stock.low", "stock.valuation",
    "stock.locations", "stock.transfers", "stock.reservations",
    "stock.counts", "stock.receipts", "stock.byplace", "stock.variances",
  ],
  sections: [
    "stock",
  ],
  reducers: [
    "stk-item-add", "stk-item-edit", "stk-in", "stk-out", "stk-adjust",
    "stk-void", "stk-place-add", "stk-place-edit", "stk-xfer-send",
    "stk-xfer-receive", "stk-xfer-cancel", "stk-res-add", "stk-res-release",
    "stk-count-start", "stk-count-line", "stk-count-close",
    "stk-count-cancel", "stk-req-raise", "stk-req-close",
  ],
  stateKeys: [
    "stock",
  ],
  slices: 1,
};
