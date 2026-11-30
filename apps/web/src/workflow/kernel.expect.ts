/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "setup.workflows",
  ],
  sections: [
    "workflow",
  ],
  reducers: [
    "wf-save", "wf-switch",
  ],
  stateKeys: [
    "wfChains", "wfLog", "nextWf",
  ],
  slices: 1,
};
