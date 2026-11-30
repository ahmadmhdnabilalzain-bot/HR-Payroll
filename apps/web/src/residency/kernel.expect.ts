/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "setup.residency",
  ],
  sections: [
    "residency",
  ],
  reducers: [
    "res-set", "res-propose", "res-book", "res-decline", "res-withdraw",
  ],
  stateKeys: [
    "residency",
  ],
  slices: 1,
};
