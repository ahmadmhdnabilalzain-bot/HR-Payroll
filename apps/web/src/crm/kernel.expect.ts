/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "crm.overview", "crm.leads", "crm.contacts", "crm.pipeline",
    "crm.activities", "crm.quotes", "crm.renewals", "crm.nudges",
    "crm.reports", "setup.crm-templates",
  ],
  sections: [
    "crm",
  ],
  reducers: [
    "crm-template-set", "crm-template-edit", "crm-template-add",
    "crm-company-save", "crm-contact-save", "crm-lead-save", "crm-lead-state",
    "crm-lead-convert", "crm-opp-save", "crm-opp-move", "crm-activity-add",
    "crm-activity-done", "crm-activity-reopen", "crm-attach", "crm-detach",
    "crm-note", "crm-quote-save", "crm-quote-submit", "crm-quote-decide",
    "crm-quote-takeback", "crm-quote-send", "crm-quote-answer",
    "crm-quote-revise", "crm-quote-convert", "crm-nudge-send",
    "crm-renewal-start", "crm-renewal-close",
  ],
  stateKeys: [
    "crm",
  ],
  slices: 1,
};
