/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "einvx.outbox", "einvx.log",
  ],
  sections: [
    "einvx",
  ],
  reducers: [
    "einvx-send", "einvx-resend", "einvx-recheck",
  ],
  stateKeys: [
    "einvxSent", "einvxRefs", "einvxSeq", "einvxLog",
  ],
  slices: 1,
};
