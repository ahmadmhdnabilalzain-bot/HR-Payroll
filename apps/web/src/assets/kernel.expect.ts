/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "assets.register", "assets.categories", "assets.run", "assets.report",
  ],
  sections: [
    "assets",
  ],
  reducers: [
    "fa-asset-add", "fa-asset-edit", "fa-run-prepare", "fa-run-withdraw",
    "fa-run-decide", "fa-dispose", "fa-cat-ask", "fa-cat-decide",
    "fa-cat-withdraw",
  ],
  stateKeys: [
    "assets",
  ],
  slices: 1,
};
