/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "setup.calsync", "me.calsync",
  ],
  sections: [
    "calsync",
  ],
  reducers: [
    "cal-settings", "cal-connect", "cal-disconnect", "cal-sync",
    "cal-demo-change",
  ],
  stateKeys: [
    "calsync",
  ],
  slices: 1,
};
