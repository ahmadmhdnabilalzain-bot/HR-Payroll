/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "hireplus.stages.editor",
  ],
  sections: [
    "hire-stages",
  ],
  reducers: [
    "stages-edit", "stages-undo",
  ],
  stateKeys: [
    "stageLog", "nextStage",
  ],
  slices: 1,
};
