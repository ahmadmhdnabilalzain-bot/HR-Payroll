/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "verify.cases", "verify.settings",
  ],
  sections: [
    "talent-verify",
  ],
  reducers: [
    "verify-close", "verify-consent", "verify-decide", "verify-doc",
    "verify-open", "verify-result", "verify-retention", "verify-send",
    "verify-signoff", "verify-start", "verify-type-add", "verify-type-on",
    "verify-undo",
  ],
  stateKeys: [
    "verifyLog", "verifyNext",
  ],
  slices: 1,
};
