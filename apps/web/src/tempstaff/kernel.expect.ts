/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "time.tempstaff",
  ],
  sections: [
    "tempstaff",
  ],
  itemKinds: [
    "tempsheet",
  ],
  fixKinds: [
    "tempsheet",
  ],
  reducers: [
    "tmp-agency-add", "tmp-agency-check", "tmp-agency-status",
    "tmp-worker-add", "tmp-worker-rate", "tmp-worker-active", "tmp-place",
    "tmp-unplace", "tmp-copy-week", "tmp-sheet-enter", "tmp-sheet-sign",
    "tmp-sheet-decline", "tmp-sheet-reopen", "tmp-invoice-total",
    "tmp-invoice-handoff", "tmp-invoice-take-back",
  ],
  stateKeys: [
    "tmpAgencies", "tmpWorkers", "tmpPlaces", "tmpSheets", "tmpInvoices",
  ],
  slices: 1,
};
