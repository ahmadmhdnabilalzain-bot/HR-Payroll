/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: ["preboarding.board"],
  sections: ["preboarding"],
  reducers: [
    "pre-start", "pre-upload", "pre-verify",
    "pre-reject", "pre-personal", "pre-sign", "pre-remind", "pre-revoke",
    "pre-dayone",
  ],
  stateKeys: ["prePacks", "preNext"],
  slices: 1,
};
