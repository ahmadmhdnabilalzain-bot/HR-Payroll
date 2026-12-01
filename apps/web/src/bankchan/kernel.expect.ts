/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "bankchan.page",
  ],
  sections: [
    "bankchan",
  ],
  reducers: [
    "bc-send", "bc-read", "bc-direct",
  ],
  stateKeys: [
    "bankChan",
  ],
  slices: 1,
};
