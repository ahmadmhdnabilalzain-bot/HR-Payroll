import { confirmations } from "../../demo/derive";
import { formatDate, formatDayMonth } from "../../i18n/format";
import { countOf } from "../../nav/registry";
import type { Area, NavCtx } from "../../nav/types";
import type { StatusTone } from "../../ui/templates";

/**
 * One line per Setup area for the Setup home: what is set there, or
 * where it stands. A live state wins (requests waiting, a connection
 * failing, a fund to confirm) and carries a status word with its dot;
 * otherwise the line says what the area holds, read from the data
 * where the data has it. No amounts and no names.
 */
export interface AreaSummary {
  text: string;
  /** Present only when there is a state to act on or a check done. */
  tone?: StatusTone;
}

type Line = string | { en: string; ar: string } |
  ((c: NavCtx) => AreaSummary | string);

/** What each area holds, by area id (every Setup area has one). */
export const SETUP_LINES: Readonly<Record<string, Line>> = {
  "setup.custom-fields": "Extra fields on a person's record",
  "setup.wps-route": "How salary pay is routed for the pay run",
  "entities.profile": "Each entity's profile, letterhead and pay calendar",
  "setup.group-view": "Whether the group of entities is shown",
  "setup.jobs": "Job titles and grades",
  "intel.settings": "Which workforce intelligence modules are on, and " +
    "their targets",
  "setup.pro": "The outside firm that handles government paperwork",
  "setup.grades": "Grades, starting levels and who reports to whom",
  "setup.documents": "Which papers each person needs",
  "setup.letters": "Letters HR sends, with their wording",
  "setup.who-signs": "Who signs each letter and request, in order",
  "setup.request-templates": "Request and letter templates HR can edit",
  "setup.checklists": "Steps for joining and leaving",
  "setup.kpis": "Goals a manager can set",
  "setup.rule-packs": "The rules pay follows, each with its source",
  "setup.leave": "Leave types, days and carry-over",
  "setup.hours": "Working week and overtime limits",
  "setup.holidays": "Public holidays and Ramadan hours",
  "setup.devices": "Clocks that send punches",
  "setup.public-holidays": "This year's holidays on a calendar",
  "setup.paygroups": "Who is paid together, and when",
  "setup.payelements": (c) => confirmations(c.data).length > 0
    ? { text: "Pension fund to confirm", tone: "warn" }
    : "Allowances, deductions and how each is paid",
  "setup.eos": "Gratuity and final settlement",
  "setup.candidate-retention": (c) =>
    c.state.hireCost.retentionMonths === null
      ? { text: "No retention period set: choose one", tone: "warn" }
      : `Candidate data kept ${c.state.hireCost.retentionMonths} ` +
        "months after a requisition closes",
  "ip.settings": "Accrual method, hold-back and the pay intelligence choices",
  "setup.deductions": "Caps on what pay can be reduced by",
  "setup.pterms": "Company defaults for terms and pay terms",
  "setup.pterms-categories": "Employee categories, including contingent",
  "setup.suspension": "What pay does while someone is suspended",
  "setup.data-import": "Load people and opening balances from a file",
  "setup.pay-policy": "Payment account policy and the cut-off day",
  "setup.day-rules": "The standard day, overtime windows and premiums",
  "setup.calsync": "Calendar connectors and what they share",
  "setup.staffing": "Staffing minimums per department",
  "setup.partleave": "Part-day leave: shortest request and hours",
  "airticket.setup": "Air ticket entitlement and allowance",
  "exppolicy.setup": "Expense limits per category and grade",
  "mileage.setup": "Mileage claims from distance, and the rate per kilometre",
  "setup.streaks": "Attendance streaks, badges and the optional team list",
  "setup.attendance-pay": "Whether short and extra hours change pay",
  "setup.mid-month-change": "Pay split across an old and a new salary",
  "setup.deduction-basis": "What each kind of deduction is taken from",
  "setup.calendar": (c) => `Payday ${formatDayMonth(
    c.data.payCalendar().payday, "en")}`,
  "setup.wps": "Salary file format and bank",
  "setup.exemptions": "People left out of a pay run, and why",
  "setup.rule-change": "No rule change waiting",
  "setup.users": "People who can sign in, and their roles",
  "setup.roles": "What each role may see and do",
  "setup.who": "Who holds each permission",
  "setup.rules": "Who signs off what",
  "setup.separation": "One person prepares, another signs off",
  "setup.signin": "Second sign-in step and single sign-on",
  "setup.review": (c) => {
    const r = c.data.home.it().review;
    return { text: `Last review ${formatDate(r.on, "en")}: ` +
      `${r.checked} users checked`, tone: "done" };
  },
  "setup.sign-off": "Amounts that need a second signer",
  "setup.access-requests": "No access request waiting",
  "setup.splits": "Ask to change who signs off",
  "setup.cover": "Who decides when someone is away",
  "setup.auditor": "Read-only access for an auditor",
  "setup.keys": (c) => {
    const n = c.data.home.it().keys.length;
    return n === 0 ? "No keys yet"
      : `${n} ${n === 1 ? "key" : "keys"}, read only`;
  },
  "setup.hooks": (c) => {
    const hooks = c.data.home.it().hooks;
    const bad = hooks.filter((h) => h.status === "failing").length;
    return bad > 0 ? { text: `${bad} of ${hooks.length} failing`,
      tone: "warn" }
      : { text: `All ${hooks.length} working`, tone: "done" };
  },
  "setup.whatsapp": "Decide requests from a WhatsApp message",
  "setup.connectors": "Accounting and ERP layouts: map, demo run, check",
  "setup.monitor-rules": "When an error should tell the IT manager",
  "setup.messaging": "Notices and locked payslip links to a phone, demo",
  "setup.messaging-log": "Who was sent what, and where each message stands",
  "setup.calendar-feeds": "Leave and holidays in a calendar app",
  "setup.email-in": "Papers sent by email land on the record",
  "setup.erp": "People kept in step with the finance system",
  "setup.feature-switches": "Projects, forecast and demo connectors: on or off",
  "setup.demo-connectors": "Demo sales and issue connectors, off until on",
  "intel.culture-settings": "Which people and culture modules are on, " +
    "and their gates",
  "setup.gl": "The payroll journal for the ledger",
  "ledger.expense-map": "Which account each kind of expense is booked to",
  "setup.crm-templates": "The sales pipeline: stages, fields and rules",
  "setup.helpdesk": "Service desk queues, service limits and canned replies",
  "setup.hire-rules": "Job templates and who signs a hiring request",
  "setup.workflows": "Custom sign-off routes, off until switched on",
  "talentsw.setup": "Switch the talent extras on or off",
  // NEEDS NATIVE REVIEW: the Arabic line is authored by Claude.
  "hireplus.setup": { en: "Switch the hiring extras on or off",
    ar: "تشغيل إضافات التوظيف أو إيقافها" },
  "b6.switches": "Switch the four time features on or off",
  "xtra.setup": "Switch polls, and points and rewards, on or off",
  "perfsw.setup": "Switch the performance extras on or off",
  "finswitch.connectors": "Accounting connectors, off until switched on",
  "finswitch.filedrop": "Reports by SFTP, off until switched on",
  "finswitch.einvx": "E-invoicing exchange, off until switched on",
  "payprop.table": "Rating bands and budget pool for pay proposals",
  "verify.settings": "Background check types and how long cases are kept",
  "setup.teams": "Decision messages in Teams",
  "setup.parallel": "Old payroll against this one, line by line",
  "setup.company": "Name, licence and addresses",
  "setup.import": "Bring people in from a spreadsheet",
  "setup.location": "Where the data is stored",
  "setup.privacy": "How long records are kept",
  "setup.privacy-register": "Which personal data is kept, and why",
  "setup.privacy-requests": "People asking to see or remove their data",
  "setup.privacy-run": "Records due for deletion",
  "setup.second-step": "Which actions ask for a second check",
  "setup.photo-privacy": "Pictures are stored without their location",
  "setup.residency": "Where the company says its data is kept",
  "setup.config-versions": "Versions of the company's settings",
  "setup.chat-cards": "Decision cards for the client's chat tool",
  "setup.directory-sync": "Directory sync: mapping and rules, Demo connectors",
  "setup.directory-sync-run": "Directory sync: preview and IT sign-off",
  "setup.directory-sync-log": "Directory sync: the run log",
  "setup.notice-channels": "Chat and messaging notices, Demo connectors",
  "setup.notice-channels-log": "Notice delivery log",
  "setup.esign-provider": "Signature providers: the Demo signature provider",
  "setup.notify-email": "E-mail notices and the demo mailbox",
  "setup.sso": "Company sign-in: the demo identity provider",
  "setup.hook-events": "The event types a demo webhook can send",
  "setup.hook-add": "A new demo endpoint, with signed deliveries",
  "setup.security-review": "In-house security review, not a certificate",
  "setup.help": "Guides, and who to ask",
  "purchase.settings": "Purchase tolerances and sign-off routes",
  "contracts.setup": "How early contracts remind, and who owns a new one",
  "intel.ops-settings": "Switches for the insight tools, and your own dates",
};

/** The area's line: its waiting count first, else what it holds. */
export function setupSummary(a: Area, c: NavCtx,
  lang: "en" | "ar" = "en"): AreaSummary {
  const n = countOf(a, c);
  if (n !== null) {
    return { text: `${n} waiting`, tone: a.stopsPay === true ? "stop"
      : "warn" };
  }
  const line = SETUP_LINES[a.id];
  if (line === undefined) return { text: "" };
  if (typeof line === "object") return { text: line[lang] };
  const v = typeof line === "string" ? line : line(c);
  return typeof v === "string" ? { text: v } : v;
}
