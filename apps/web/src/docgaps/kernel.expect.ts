/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "people.docgaps", "me.docgaps",
  ],
  sections: [
    "docgaps",
  ],
  reducers: [
    "dg-starter", "dg-rule-add", "dg-rule-edit", "dg-rule-active",
    "dg-remind", "dg-waive", "dg-unwaive",
  ],
  stateKeys: [
    "dgRules", "dgReminders", "dgWaivers", "dgSeq",
  ],
  slices: 1,
};
