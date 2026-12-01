/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "hireplus.tags.list",
  ],
  reducers: [
    "candtag-add", "candtag-remove", "candtag-search-save",
    "candtag-search-delete", "candtag-undo",
  ],
  stateKeys: [
    "candTagLog", "nextCandTag",
  ],
  slices: 1,
};
