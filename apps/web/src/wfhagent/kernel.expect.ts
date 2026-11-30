/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "me.wfh-agent", "time.wfh-agent",
  ],
  sections: [
    "wfh-agent",
  ],
  reducers: [
    "wfha-consent", "wfha-withdraw", "wfha-start", "wfha-send", "wfha-pause",
    "wfha-resume", "wfha-stop", "wfha-history", "wfha-retention",
  ],
  stateKeys: [
    "wfhAgent",
  ],
  slices: 1,
};
