/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "people.suspension", "setup.suspension", "me.suspension",
  ],
  sections: [
    "suspension",
  ],
  itemKinds: [
    "suspension",
  ],
  fixKinds: [
    "suspension",
  ],
  reducers: [
    "susp-open", "susp-signoff", "susp-decline", "susp-takeback", "susp-lift",
    "susp-review", "susp-policy",
  ],
  stateKeys: [
    "suspCases", "suspPolicy", "suspSeq",
  ],
  slices: 1,
};
