/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "airticket.mine", "airticket.register", "airticket.claims",
    "airticket.setup",
  ],
  sections: [
    "airticket",
  ],
  reducers: [
    "at-settings", "at-entitle", "at-claim", "at-claim-sign",
    "at-claim-decline", "at-claim-book", "at-link",
  ],
  stateKeys: [
    "atSettings", "atEntitlements", "atClaims", "atNext",
  ],
  slices: 1,
};
