/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "feedback.feed", "feedback.give", "feedback.ask", "feedback.concerns",
  ],
  sections: [
    "perf-feedback",
  ],
  reducers: [
    "fb-give", "fb-request", "fb-reply", "fb-concern", "fb-concern-close",
  ],
  stateKeys: [
    "perfFeedback", "perfRequests", "perfConcerns", "nextFeedback",
  ],
  slices: 1,
};
