/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "engage.surveys", "engage.builder", "engage.wall", "me.engage-surveys",
    "me.engage-give",
  ],
  sections: [
    "engage",
  ],
  reducers: [
    "engage-survey", "engage-answer", "engage-kudo", "engage-hide",
    "engage-unhide",
  ],
  stateKeys: [
    "engage",
  ],
  slices: 1,
};
