/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "setup.connectors",
  ],
  reducers: [
    "conn-log", "conn-retry",
  ],
  stateKeys: [
    "connLog", "nextConn",
  ],
  slices: 1,
};
