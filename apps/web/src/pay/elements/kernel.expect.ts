/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "payelements.list", "payelements.contributions",
  ],
  sections: [
    "payelements",
  ],
  reducers: [
    "pel-create", "pel-change", "pel-end", "pel-setting",
  ],
  stateKeys: [
    "payElements",
  ],
  slices: 1,
};
