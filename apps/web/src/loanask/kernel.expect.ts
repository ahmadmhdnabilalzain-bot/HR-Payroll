/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "me.loan-ask", "loanask.list",
  ],
  sections: [
    "loanask",
  ],
  reducers: [
    "lr-send", "lr-sign", "lr-decline", "lr-undo", "lr-withdraw", "lr-paid",
    "lr-policy",
  ],
  stateKeys: [
    "loanAsk",
  ],
  slices: 1,
};
