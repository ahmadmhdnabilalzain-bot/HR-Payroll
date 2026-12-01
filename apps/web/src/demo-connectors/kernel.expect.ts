/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "setup.demo-connectors",
  ],
  sections: [
    "demo-connectors",
  ],
  reducers: [
    "dcn-run", "dcn-map",
  ],
  stateKeys: [
    "demoConnLinks", "demoConnRemote", "demoConnOff", "demoConnRuns",
    "demoConnSeq",
  ],
  slices: 1,
};
