/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "engage.surveys", "engage.builder", "engage.wall", "me.engage-surveys",
    "me.engage-give", "xtra.setup", "polls.list", "polls.builder",
    "points.mine", "points.redeem", "points.rewards", "points.report",
  ],
  sections: [
    "engage", "engage-extras",
  ],
  reducers: [
    "engage-survey", "engage-answer", "engage-kudo", "engage-hide",
    "engage-unhide", "xtra-switch", "xtra-switch-undo", "poll-save",
    "poll-vote", "points-grant", "points-redeem", "points-redeem-decide",
    "points-report", "points-report-resolve", "reward-save",
  ],
  stateKeys: [
    "engage", "xtraOn", "xtraLog", "nextXtraEdit", "xpolls", "xpoints",
  ],
  slices: 4,
};
