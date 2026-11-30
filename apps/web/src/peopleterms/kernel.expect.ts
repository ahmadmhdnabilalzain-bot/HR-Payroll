/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "people.terms", "setup.pterms", "setup.pterms-categories",
    "reports.pterms-category", "me.pterms",
  ],
  sections: [
    "pterms",
  ],
  reducers: [
    "pt-policy-save", "pt-terms-propose", "pt-terms-signoff",
    "pt-terms-decline", "pt-terms-takeback", "pt-cat-save", "pt-cat-assign",
    "pt-cat-undo",
  ],
  stateKeys: [
    "ptPolicy", "ptChanges", "ptCategories", "ptAssign",
  ],
  slices: 1,
};
