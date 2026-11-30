/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "einvoice.readiness", "einvoice.checks", "einvoice.export",
  ],
  sections: [
    "einvoice",
  ],
  reducers: [
    "einv-log",
  ],
  stateKeys: [
    "einvoice",
  ],
  slices: 1,
};
