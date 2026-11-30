/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "contracts.overview", "contracts.register", "contracts.obligations",
    "contracts.library", "contracts.setup",
  ],
  sections: [
    "contracts",
  ],
  reducers: [
    "con-save", "con-send", "con-signoff", "con-decline", "con-reopen",
    "con-renew", "con-end", "con-ob-add", "con-ob-done", "con-ob-reopen",
    "con-doc-add", "con-doc-remove", "con-link-add", "con-link-remove",
    "con-setting",
  ],
  stateKeys: [
    "contracts",
  ],
  slices: 1,
};
