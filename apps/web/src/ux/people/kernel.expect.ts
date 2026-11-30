/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "uxpeople.care",
  ],
  sections: [
    "uxpeople",
  ],
  reducers: [
    "ux-delegate", "ux-undelegate", "ux-empathy-set", "ux-care-add",
    "ux-care-undo",
  ],
  stateKeys: [
    "uxPeople",
  ],
  slices: 1,
};
