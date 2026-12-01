/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "setup.esign-provider", "people.esign-send", "people.esign-status",
  ],
  sections: [
    "esign-provider",
  ],
  reducers: [
    "esign-provider-log",
  ],
  stateKeys: [
    "epLog", "nextEp",
  ],
  slices: 1,
};
