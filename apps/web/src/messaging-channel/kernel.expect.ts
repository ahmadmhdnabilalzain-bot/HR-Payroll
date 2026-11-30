/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "setup.messaging", "setup.messaging-log", "me.messaging",
  ],
  sections: [
    "messaging",
  ],
  reducers: [
    "msg-log",
  ],
  stateKeys: [
    "msgLog", "nextMsg",
  ],
  slices: 1,
};
