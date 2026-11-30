/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "talentsw.setup",
  ],
  sections: [
    "talent-extras",
  ],
  reducers: [
    "talent-switch", "talent-switch-undo",
  ],
  stateKeys: [
    "talentOn", "talentLog", "nextTalentEdit",
  ],
  slices: 1,
};
