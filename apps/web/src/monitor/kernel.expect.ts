/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "monitor.errors", "monitor.uptime", "setup.monitor-rules",
  ],
  sections: [
    "monitor",
  ],
  reducers: [
    "mon-log",
  ],
  stateKeys: [
    "monLog", "nextMon",
  ],
  slices: 1,
};
