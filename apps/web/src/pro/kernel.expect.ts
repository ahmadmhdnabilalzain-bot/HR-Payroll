/** What this module adds, read by kernel-registry.test.ts. */
export default {
  reducers: [
    "pro-fin-decide", "pro-fin-undecide", "pro-handoff", "pro-pay",
    "pro-unpay", "pro-unhandoff",
  ],
  stateKeys: [
    "proFinance", "proHandoffs", "proPayments", "proRenewed",
  ],
};
