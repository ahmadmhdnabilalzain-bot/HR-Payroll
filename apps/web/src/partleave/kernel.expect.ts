/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "time.partleave", "time.partleave-signoff", "time.partleave-book",
    "setup.partleave",
  ],
  sections: [
    "partleave",
  ],
  reducers: [
    "pl-settings", "pl-raise", "pl-signoff", "pl-book", "pl-decline",
    "pl-withdraw",
  ],
  stateKeys: [
    "partSettings", "partRequests",
  ],
  slices: 1,
};
