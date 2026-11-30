/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "me.leave-advance", "leaveadv.list",
  ],
  sections: [
    "leaveadv",
  ],
  reducers: [
    "la-send", "la-sign", "la-decline", "la-undo", "la-withdraw", "la-paid",
    "la-policy",
  ],
  stateKeys: [
    "leaveAdv",
  ],
  slices: 1,
};
