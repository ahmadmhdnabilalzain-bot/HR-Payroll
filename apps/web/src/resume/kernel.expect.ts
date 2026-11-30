/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "time.duty-resumption",
  ],
  sections: [
    "resume",
  ],
  reducers: [
    "resume-confirm", "resume-undo", "resume-policy",
  ],
  stateKeys: [
    "resumes", "resumePolicy",
  ],
  slices: 1,
};
