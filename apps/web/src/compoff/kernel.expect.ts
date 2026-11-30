/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "time.comp-off-ledger", "me.comp-off",
  ],
  sections: [
    "compoff",
  ],
  reducers: [
    "co-work", "co-ask", "co-sign", "co-decline", "co-undo", "co-withdraw",
    "co-rule",
  ],
  stateKeys: [
    "compOff",
  ],
  slices: 1,
};
