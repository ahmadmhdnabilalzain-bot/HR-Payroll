/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "labour.crews", "labour.papers", "labour.trades", "labour.report",
  ],
  sections: [
    "labour",
  ],
  itemKinds: [
    "labour",
  ],
  reducers: [
    "labour-log", "labour-unlog",
  ],
  stateKeys: [
    "labour",
  ],
  slices: 1,
};
