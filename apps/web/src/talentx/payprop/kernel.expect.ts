/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "payprop.proposals", "payprop.table", "payprop.report",
  ],
  sections: [
    "talent-payprop",
  ],
  reducers: [
    "payprop-book", "payprop-comment", "payprop-decide", "payprop-pool-set",
    "payprop-pool-undo", "payprop-prepare", "payprop-submit",
    "payprop-table-set", "payprop-table-undo", "payprop-unbook",
    "payprop-uncomment", "payprop-undecide", "payprop-unprepare",
    "payprop-unsubmit",
  ],
  stateKeys: [
    "nextPp", "ppPools", "ppProposals", "ppTable",
  ],
  slices: 1,
};
