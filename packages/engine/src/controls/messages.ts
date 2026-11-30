/** Wording for the codes the controls engine returns. */
export const EN = {
  "SOD_BLOCKED": "This gives {who} rights that must be kept apart: " +
    "{rules}. Choose another role, or ask a system administrator to " +
    "accept it with a reason.",
  "SOD_REASON_NEEDED": "This gives {who} conflicting rights: {rules}. " +
    "To go ahead, write which control covers it, then save again.",
  "AUDITOR_END_NOT_FUTURE": "Choose an end date in the future.",
  "AUDITOR_TOO_LONG": "Auditor access can last at most {days} days.",
  "NEVER_SIGNED_IN": "Has never signed in",
  "STALE": "No sign-in for {days} days",
  "NOT_REVIEWED": "Not yet reviewed this period",
  "DATA_OWNER": "data owner",
  "LINE_MANAGER": "line manager",
  "REVIEW_OWNER": "review owner",
  "OTHER_ADMINISTRATOR": "another administrator",
  "rule.pay-run": "No one both prepares and signs off a pay run",
  "rule.salary-pay": "No one both sees salaries and signs off the run",
  "rule.access-pay": "No one both manages access and signs off the run",
  "rule.file-approve": "No one both sends the salary file and signs " +
    "off the run",
} as const;

export type ControlsMessageKey = keyof typeof EN;
export { AR } from "./messages-ar";
