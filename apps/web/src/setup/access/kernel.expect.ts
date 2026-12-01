/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "setup.sso",
  ],
  reducers: [
    "hook-add", "hook-replay", "hook-secret-shown",
  ],
  stateKeys: [
    "hooksAdded", "hooksReplayed", "hooksSecretShown",
  ],
};
