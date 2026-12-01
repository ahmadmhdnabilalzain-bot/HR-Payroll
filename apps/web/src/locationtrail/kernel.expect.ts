/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "time.location-trail", "time.location-trail-setup",
    "me.location-trail",
  ],
  sections: [
    "trail",
  ],
  reducers: [
    "lt-company", "lt-retention", "lt-purge", "lt-consent", "lt-sample",
  ],
  stateKeys: [
    "locTrail",
  ],
  slices: 1,
};
