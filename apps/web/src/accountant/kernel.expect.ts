/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "accountant.workspace",
  ],
  sections: [
    "accountant",
  ],
  reducers: [
    "acct-grant", "acct-ungrant", "acct-extend", "acct-extend-undo",
    "acct-revoke", "acct-reinstate", "acct-share", "acct-unshare",
    "acct-withdraw", "acct-rewind", "acct-comment", "acct-uncomment",
    "acct-resolve", "acct-reopen", "acct-view",
  ],
  stateKeys: [
    "acctGrant", "acctRevoked", "acctChanges", "acctShares", "acctComments",
    "acctResolved", "acctViews", "nextAcct",
  ],
  slices: 1,
};
