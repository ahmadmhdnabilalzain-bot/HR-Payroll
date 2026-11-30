/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "time.warnings", "me.warnings",
  ],
  sections: [
    "warnings",
  ],
  itemKinds: [
    "warning",
  ],
  fixKinds: [
    "warning",
  ],
  reducers: [
    "warn-book", "warn-decline", "warn-statement", "warn-letter",
    "warn-issue", "warn-grieve", "warn-answer", "warn-revoke",
    "warn-settings", "warn-sick-open", "warn-sick-evidence",
    "warn-sick-decide",
  ],
  stateKeys: [
    "warnCases", "warnSettings", "warnSeq",
  ],
  slices: 1,
};
