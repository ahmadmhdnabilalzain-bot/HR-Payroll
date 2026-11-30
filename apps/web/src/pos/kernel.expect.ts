/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "pos.till", "pos.overview", "pos.sales", "pos.shifts", "pos.returns",
    "pos.products", "pos.setup",
  ],
  sections: [
    "pos",
  ],
  reducers: [
    "pos-product-add", "pos-product-edit", "pos-setup", "pos-shift-open",
    "pos-shift-close", "pos-sale", "pos-void", "pos-return",
    "pos-signoff-ask", "pos-signoff-decide", "pos-offline", "pos-sync",
  ],
  stateKeys: [
    "pos",
  ],
  slices: 1,
};
