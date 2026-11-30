/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "time.billing", "time.billing-drafts", "me.project-hours",
  ],
  sections: [
    "billing",
  ],
  reducers: [
    "bill-log", "bill-unlog", "bill-sign", "bill-unsign", "bill-draft",
    "bill-hand", "bill-withdraw",
  ],
  stateKeys: [
    "billLogs", "billSigned", "billDrafts", "billSeq",
  ],
  slices: 1,
};
