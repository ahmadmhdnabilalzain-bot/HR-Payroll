/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: ["preboarding.board"],
  sections: ["preboarding"],
  reducers: [
    "pre-settings", "pre-start", "pre-upload", "pre-verify",
    "pre-reject", "pre-personal", "pre-sign", "pre-remind", "pre-revoke",
    "pre-dayone",
  ],
  stateKeys: ["preSettings", "prePacks", "preNext"],
  slices: 1,
};
