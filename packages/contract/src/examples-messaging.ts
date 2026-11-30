/** Fictional messaging channel and removal examples (no pay). */
const EMP = "7b1e0f84-0000-4000-8000-000000000f01";
const HR = "7b1e0f84-0000-4000-8000-000000000f02";
const ID = "7b1e0f84-0000-4000-8000-000000000f03";
const AT = "2026-11-30T08:00:00.000Z";
const LATER = "2026-11-30T09:15:00.000Z";

const notices = { "payslip-ready": true, "pay-paid": true,
  "leave-booked": true, "leave-declined": true };

const entry = { id: ID, seq: 1, reference: "MSG-0001", employeeId: EMP,
  kind: "test-notice", channel: "demo", simulated: true,
  state: "delivered", reason: "", sentBy: HR, at: AT };

const report = { pseudonym: "Former employee 0042",
  retainFrom: "2026-11-30", payUntil: "2031-11-30",
  legalUntil: "2031-11-30", lines: [
    { what: "name", handling: "anonymise", why: "personal", count: 1 },
    { what: "email", handling: "anonymise", why: "personal", count: 1 },
    { what: "number", handling: "keep", why: "link", count: 1 }] };

const request = { id: ID, employeeId: EMP, reason: "left-company",
  status: "signed", raisedBy: EMP, raisedAt: AT, decidedBy: HR,
  decidedAt: LATER, report };

/** One valid example per schema (the PII keys are never in them). */
export const MESSAGING_PRIVACY_EXAMPLES: Readonly<Record<string,
  unknown>> = {
  MessagingOptIn: { employeeId: EMP, optedIn: true, reachable: true,
    at: AT },
  MessagingOptInSet: { optIn: true, phone: "+971 50 000 0001" },
  MessagingSettings: { version: 1, channel: "demo", notices,
    unreachable: ["0000"], setBy: HR, setAt: AT },
  MessagingSettingsPut: { expectedVersion: 0, channel: "demo", notices,
    unreachable: ["0000"] },
  MessagingDemoSend: { key: ID, employeeId: EMP, kind: "payslip-ready",
    month: "2026-10" },
  MessagingLogEntry: entry,
  MessagingLog: { items: [entry] },
  PrivacyRemovalSettings: { removalOnRequest: false },
  PrivacyRemovalCreate: { employeeId: EMP, reason: "left-company" },
  PrivacyRemovalDecide: { verdict: "sign" },
  PrivacyRemovalReport: report,
  PrivacyRemovalRequest: request,
  PrivacyRemovalList: { items: [request] },
};
