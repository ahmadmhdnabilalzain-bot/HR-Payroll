/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "taxreturns.vat", "taxreturns.ct",
  ],
  sections: [
    "taxreturns",
  ],
  reducers: [
    "tax-claim", "tax-portal", "tax-adj-add", "tax-adj-remove", "tax-sbr",
    "tax-step", "tax-undo", "tax-decline", "tax-pdf",
  ],
  stateKeys: [
    "taxReturns",
  ],
  slices: 1,
};
