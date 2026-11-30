/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "pay.gm",
  ],
  reducers: [
    "pay-notice-send", "pay-notice-undo", "pay-notice-read",
  ],
  audits: [
    "pay-request", "pay-withdraw", "pay-restore", "fine-decide", "fine-undo",
    "pay-notice-send", "pay-notice-undo", "pay-notice-read",
  ],
  stateKeys: [
    "payNotices",
  ],
};
