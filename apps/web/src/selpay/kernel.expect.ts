/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "pay.selective-payments",
  ],
  sections: [
    "selpay",
  ],
  reducers: [
    "selpay-split", "selpay-signoff", "selpay-release", "selpay-undo",
    "selpay-policy",
  ],
  stateKeys: [
    "selPay",
  ],
  slices: 1,
};
