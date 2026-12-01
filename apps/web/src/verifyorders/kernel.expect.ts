/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "hireplus.verifylink.orders",
  ],
  sections: [
    "verify-orders",
  ],
  reducers: [
    "verifyorders-checks", "verifyorders-collect",
    "verifyorders-consent", "verifyorders-decide", "verifyorders-doc",
    "verifyorders-open", "verifyorders-send", "verifyorders-undo",
  ],
  stateKeys: [
    "verifyLinkLog", "verifyLinkNext",
  ],
  slices: 1,
};
