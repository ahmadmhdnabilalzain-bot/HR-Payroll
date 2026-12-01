/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "pay.acct-split",
    "me.acct-split",
  ],
  sections: [
    "acct-split",
    "acct-split-me",
  ],
  reducers: [
    "acct-split-setting", "acct-split-request", "acct-split-hr",
    "acct-split-second", "acct-split-decline",
  ],
  stateKeys: [
    "acctSplit",
  ],
  slices: 1,
};
