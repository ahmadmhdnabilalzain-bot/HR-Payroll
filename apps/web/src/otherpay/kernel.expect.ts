/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "otherpay.list",
  ],
  sections: [
    "otherpay",
  ],
  reducers: [
    "op-save", "op-send", "op-sign", "op-decline", "op-undo", "op-paid",
  ],
  stateKeys: [
    "otherPay",
  ],
  slices: 1,
};
