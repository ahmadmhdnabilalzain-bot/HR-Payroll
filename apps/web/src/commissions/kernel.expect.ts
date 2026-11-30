/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "commissions.statements", "commissions.clawbacks", "commissions.report",
    "commissions.settings",
  ],
  sections: [
    "commissions",
  ],
  itemKinds: [
    "agent-statement",
  ],
  fixKinds: [
    "commissions",
  ],
  reducers: [
    "agentcom-prepare", "agentcom-unprepare", "agentcom-decide",
    "agentcom-undecide", "agentcom-book", "agentcom-unbook",
    "agentcom-setting", "agentcom-setting-undo",
  ],
  stateKeys: [
    "agentMonths", "agentSettings", "nextAgentSetting",
  ],
  slices: 1,
};
