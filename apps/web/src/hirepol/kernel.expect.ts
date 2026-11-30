/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "setup.hire-rules", "hirepol.check",
  ],
  sections: [
    "hirepol",
  ],
  reducers: [
    "hp-chain", "hp-nationality", "hp-tpl-save", "hp-tpl-reset", "hp-tpl-add",
    "hp-tpl-remove", "hp-check", "hp-check-undo",
  ],
  stateKeys: [
    "hirePol",
  ],
  slices: 1,
};
