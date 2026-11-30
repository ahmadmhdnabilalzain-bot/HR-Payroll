/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "me.settlement-doc",
  ],
  sections: [
    "exitdoc",
  ],
  reducers: [
    "settle-doc-issue", "settle-doc-sign", "settle-doc-refuse",
    "settle-doc-withdraw", "settle-doc-undo", "exit-policy-set",
    "exit-notice-set",
  ],
  stateKeys: [
    "settleDocs", "nextSettleDoc", "exitPolicy", "noticeOverrides",
  ],
  slices: 1,
};
