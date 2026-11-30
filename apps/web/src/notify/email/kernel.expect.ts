/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "setup.notify-email", "me.notify-email", "me.demo-mailbox",
  ],
  sections: [
    "notify-email",
  ],
  reducers: [
    "notify-email-setting", "notify-email-pref", "notify-email-test",
    "notify-email-batch", "notify-email-settle",
  ],
  stateKeys: [
    "notifyEmail",
  ],
  slices: 1,
};
