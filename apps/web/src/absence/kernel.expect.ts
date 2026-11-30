/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "time.absences", "time.leave-balances", "me.absence", "time.bradford",
  ],
  sections: [
    "absence",
  ],
  itemKinds: [
    "absence",
  ],
  fixKinds: [
    "absence",
  ],
  reducers: [
    "absence-record", "absence-void", "absence-proof", "absence-keep-open",
    "absence-policy", "absence-settings", "absence-call", "absence-justify",
  ],
  stateKeys: [
    "absences", "absenceMarks", "absenceCalls", "absencePolicy",
    "absenceSettings", "absenceSeq",
  ],
  slices: 1,
};
