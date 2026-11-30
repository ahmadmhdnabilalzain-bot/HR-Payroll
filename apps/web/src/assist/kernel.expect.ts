/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "assist.me", "assist.reports", "assist.rules-me", "assist.rules",
    "assist.scan", "assist.scan-requests",
  ],
  sections: [
    "assist",
  ],
  reducers: [
    "assist-log", "assist-ai-settings",
  ],
  stateKeys: [
    "assistLog", "aiSettings", "nextAssist",
  ],
  slices: 1,
};
