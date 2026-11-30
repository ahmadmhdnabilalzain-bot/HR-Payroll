/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "subscriptions.overview", "subscriptions.contracts",
    "subscriptions.billing", "subscriptions.renewals",
    "subscriptions.plans", "subscriptions.statements",
  ],
  sections: [
    "subscriptions",
  ],
  reducers: [
    "subs-contract-add", "subs-bill-run", "subs-pause", "subs-resume",
    "subs-cancel", "subs-change", "subs-renew", "subs-recognise",
    "subs-recognise-undo", "subs-plan-add", "subs-invoice-link",
  ],
  stateKeys: [
    "subs",
  ],
  slices: 1,
};
