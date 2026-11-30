/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "marketing.overview", "marketing.campaigns", "marketing.audiences",
    "marketing.templates", "marketing.forms", "marketing.links",
    "marketing.leads", "marketing.events", "marketing.calendar",
    "marketing.performance",
  ],
  sections: [
    "marketing",
  ],
  reducers: [
    "mkt-template-save", "mkt-segment-save", "mkt-person-add",
    "mkt-consent-set", "mkt-campaign-save", "mkt-campaign-submit",
    "mkt-campaign-takeback", "mkt-campaign-signoff", "mkt-campaign-decline",
    "mkt-campaign-schedule", "mkt-campaign-send", "mkt-campaign-cancel",
    "mkt-run-due", "mkt-spend-add", "mkt-spend-remove", "mkt-link-save",
    "mkt-link-click", "mkt-form-save", "mkt-form-state", "mkt-form-submit",
    "mkt-event-save", "mkt-event-state", "mkt-register",
    "mkt-register-state", "mkt-content-save", "mkt-content-state",
    "mkt-connect", "mkt-disconnect",
  ],
  stateKeys: [
    "marketing",
  ],
  slices: 1,
};
