/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "helpdesk.overview", "helpdesk.tickets", "helpdesk.intake",
    "helpdesk.articles", "helpdesk.visits", "helpdesk.reports",
    "helpdesk.my", "setup.helpdesk",
  ],
  sections: [
    "helpdesk",
  ],
  reducers: [
    "hd-ticket-create", "hd-email-in", "hd-ticket-assign",
    "hd-ticket-queue", "hd-ticket-priority", "hd-ticket-reply",
    "hd-ticket-note", "hd-ticket-status", "hd-ticket-escalate",
    "hd-customer-message", "hd-survey-answer", "hd-handoff-task",
    "hd-visit-request", "hd-visit-set", "hd-canned-save",
    "hd-canned-remove", "hd-article-save", "hd-article-publish",
    "hd-article-vote", "hd-queue-save", "hd-policy-save",
    "hd-settings-set", "hd-clock-advance", "hd-clock-reset",
  ],
  stateKeys: [
    "helpdesk",
  ],
  slices: 1,
};
