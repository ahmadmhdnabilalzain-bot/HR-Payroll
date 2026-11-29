import type {
  Alumnus,
  Decision,
  DistanceBand,
  ExitRecord,
  Factor,
  RegulatedClass,
} from "./intel-people";
import { jobLabel, placeShort, salaryFile } from "./workforce";

/**
 * FICTIONAL seed for the people and culture intelligence modules
 * (spec docs/specs/2026-11-29-intel-people-culture.md). Every name,
 * date and figure is invented. Nothing here adds a roster person, a
 * leaving date or a settlement: alumni, survey and pulse answers are
 * off the roster, and the one planned ending a person can draft lives
 * in the app's own slice. The roster ids below are checked by a test,
 * so a renumbered roster fails loudly.
 */

/** Who HR has flagged as regulated (entered by HR, never inferred). */
export const REGULATED: Readonly<Record<string, RegulatedClass>> = {
  "emp-001": "authorised-individual", "emp-011": "authorised-individual",
  "emp-021": "authorised-individual", "emp-024": "authorised-individual",
  "emp-026": "authorised-individual", "emp-028": "authorised-individual",
  "emp-003": "material-risk-taker", "emp-004": "material-risk-taker",
  "emp-014": "material-risk-taker", "emp-016": "material-risk-taker",
};

/** The one real ending: the resignation of the person who is leaving. */
export const SEEDED_ENDINGS: readonly ExitRecord[] = [
  { employeeId: "emp-014", regulated: "material-risk-taker",
    endKind: "resignation", noticeReceivedOn: "2026-09-14",
    lastDay: "2026-10-15", nonObjection: null, notified: null,
    interview: null },
];

/** Access to close when someone leaves (tasks for IT, no content). */
export const INTEL_ACCESS_SYSTEMS: readonly string[] = ["Core banking",
  "Email and calendar", "Remote access token", "Building access card",
  "Document system"];

/** Seeded: what IT has already closed for the leaver. */
export const ACCESS_DONE_SEED: Readonly<Record<string, readonly string[]>> = {
  "emp-014": ["Email and calendar", "Building access card"],
};

export const KNOWLEDGE_QUESTIONS: readonly { id: string; label: string;
  hint: string }[] = [
  { id: "open", label: "What is open right now?",
    hint: "Work in progress, who is waiting, and the next step." },
  { id: "contacts", label: "Who matters, and why?",
    hint: "Colleagues, clients and suppliers, with what each needs." },
  { id: "routine", label: "What recurs, and when?",
    hint: "Weekly and monthly tasks, deadlines and cut-off days." },
  { id: "systems", label: "Which systems do you use for it?",
    hint: "Names only. Never access details." },
  { id: "risks", label: "What could go wrong?",
    hint: "Known risks, awkward cases and workarounds." },
  { id: "decisions", label: "What decisions are pending?",
    hint: "Who must decide, and what they need to see." },
  { id: "files", label: "Where do the files live?",
    hint: "Folders, shared drives and document names." },
  { id: "advice", label: "What would you tell your successor?",
    hint: "Anything you wish you had been told." },
];

export const KNOWLEDGE_CONSENT = "I agree that my answers and any voice " +
  "note I record are kept by the company in its knowledge wiki, read by " +
  "my manager, my successor and HR, and kept until the retention date " +
  "shown. I have not written any password, key or access detail. I can " +
  "withdraw this by asking HR.";

export const KNOWLEDGE_RETENTION_MONTHS = 36;

export interface WikiSeed { id: string; title: string; role: string;
  department: string; writtenOn: string; text: string;
  voiceNote: string | null }

/** Handover notes of earlier leavers, by role (fictional, off roster). */
export const WIKI_SEED: readonly WikiSeed[] = [
  { id: "wk-001", title: "Month-end card settlement checks",
    role: "Former operations officer", department: "dept-ops",
    writtenOn: "2025-12-18",
    text: "Run the settlement report after 18:00 on the last working day. " +
      "Match the batch count against the card scheme file before posting. " +
      "Two merchants always report late; ring them the next morning. " +
      "Files are in the shared drive under Operations, then Card settlement.",
    voiceNote: null },
  { id: "wk-002", title: "Corporate client reviews: annual cycle",
    role: "Former relationship officer", department: "dept-corp",
    writtenOn: "2026-03-02",
    text: "Annual reviews start in January. Ask credit risk for the " +
      "updated limits first, then book the client meeting. Three clients " +
      "need the review pack in Arabic. The review checklist is in the " +
      "document system under Corporate banking.",
    voiceNote: "handover-corporate-reviews.webm (2.1 MB)" },
  { id: "wk-003", title: "Branch cash order calendar",
    role: "Former branch operations lead", department: "dept-retail",
    writtenOn: "2026-05-11",
    text: "Cash orders go in on Tuesday and Thursday before noon. Eid " +
      "weeks need an extra order three days earlier. The armoured " +
      "transport slot cannot be moved after confirmation.",
    voiceNote: null },
];

/** Reasons a leaver can give, for the follow-up survey. */
export const SURVEY_REASONS: readonly { id: string; label: string }[] = [
  { id: "growth", label: "Career growth" },
  { id: "pay", label: "Pay and benefits" },
  { id: "manager", label: "My manager" },
  { id: "balance", label: "Work-life balance" },
  { id: "relocation", label: "Moving away" },
  { id: "other", label: "Something else" },
];

export const SURVEY_CONSENT = "Thirty days after my last day, send me a " +
  "short, anonymous survey about why I left. My answers are counted with " +
  "others and are never shown with my name. I can say no, and I can " +
  "stop at any question.";

/** Anonymous answers of earlier leavers (off roster; group only). */
export const SURVEY_SEED: readonly { group: string; value: string }[] = [
  ...["growth", "growth", "pay", "growth", "balance", "pay", "manager",
    "growth", "relocation", "other"].map((value) =>
    ({ group: "Retail and branches", value })),
  ...["pay", "growth", "pay", "manager", "growth", "pay", "balance"].map(
    (value) => ({ group: "Corporate and credit", value })),
  ...["growth", "balance", "other"].map((value) =>
    ({ group: "Operations and technology", value })),
  ...["pay", "growth", "relocation", "balance", "growth", "other"].map(
    (value) => ({ group: "Support functions", value })),
];

/** Pulse: 1 (low) to 5 (high), answered this week by group. */
export const PULSE_QUESTION = "How was your week?";
export const PULSE_SCALE: readonly { value: number; label: string }[] = [
  { value: 1, label: "Hard" }, { value: 2, label: "Heavy" },
  { value: 3, label: "Fine" }, { value: 4, label: "Good" },
  { value: 5, label: "Very good" },
];

export const PULSE_SEED: readonly { week: string; group: string;
  value: number }[] = [
  ...[3, 4, 3, 2, 4, 3, 5, 3].map((value) => ({ week: "2026-10-19",
    group: "Retail and branches", value })),
  ...[4, 3, 3, 4, 5, 4].map((value) => ({ week: "2026-10-19",
    group: "Head office", value })),
  ...[2, 3, 3].map((value) => ({ week: "2026-10-19",
    group: "Operations and technology", value })),
  ...[3, 3, 4, 2, 3, 4, 3].map((value) => ({ week: "2026-10-12",
    group: "Retail and branches", value })),
  ...[4, 4, 3, 3, 5].map((value) => ({ week: "2026-10-12",
    group: "Head office", value })),
];

/** The groups the app asks the pulse by (no person is in one alone). */
export const PULSE_GROUP_OF_DEPT: Readonly<Record<string, string>> = {
  "dept-retail": "Retail and branches", "dept-corp": "Head office",
  "dept-credit": "Head office", "dept-fin": "Head office",
  "dept-hr": "Head office", "dept-exec": "Head office",
  "dept-compliance": "Head office", "dept-ops": "Operations and technology",
  "dept-it": "Operations and technology",
};

/** The survey groups the same departments fall in. */
export const SURVEY_GROUP_OF_DEPT: Readonly<Record<string, string>> = {
  "dept-retail": "Retail and branches", "dept-corp": "Corporate and credit",
  "dept-credit": "Corporate and credit",
  "dept-ops": "Operations and technology",
  "dept-it": "Operations and technology", "dept-exec": "Support functions",
  "dept-compliance": "Support functions", "dept-fin": "Support functions",
  "dept-hr": "Support functions",
};

export const DECISIONS_SEED: readonly Decision[] = [
  { id: "dc-001", type: "hire",
    get title() {
      return `Hire two ${jobLabel("teller").toLowerCase()}s for the ` +
        placeShort("br-al-ain");
    },
    expected: "Queue wait at the branch under 8 minutes at peak.",
    measure: "Median peak queue wait, branch report", reviewOn: "2026-09-30",
    recordedOn: "2026-03-15", recordedByRole: "HR manager", result: "met",
    learned: "Wait fell to 7 minutes; the second hire was needed.",
    reviewedOn: "2026-10-02" },
  { id: "dc-002", type: "hire", title: "Backfill a relationship manager role",
    expected: "Role filled in 60 days with no client attrition.",
    measure: "Days to fill; clients lost in the period",
    reviewOn: "2026-08-31", recordedOn: "2026-05-20",
    recordedByRole: "General manager", result: "partly",
    learned: "Filled in 82 days; one client moved. Start the search at " +
      "notice, not at the last day.", reviewedOn: "2026-09-04" },
  { id: "dc-003", type: "promotion", title: "Promote a credit analyst to " +
    "senior analyst", expected: "Takes over two portfolios within 6 months.",
    measure: "Portfolios held, manager's note", reviewOn: "2026-06-30",
    recordedOn: "2025-12-20", recordedByRole: "General manager",
    result: "met", learned: "Took over three portfolios by month 5.",
    reviewedOn: "2026-07-03" },
  { id: "dc-004", type: "promotion", title: "Promote a team leader in " +
    "operations", expected: "Team error rate falls by a fifth in 6 months.",
    measure: "Posting error rate, operations report",
    reviewOn: "2026-10-15", recordedOn: "2026-04-10",
    recordedByRole: "HR manager", result: null, learned: "",
    reviewedOn: null },
  { id: "dc-005", type: "budget", title: "Training budget raised for the " +
    "digital programme", expected: "Digital sign-up above 60 percent of " +
    "customers by year end.", measure: "Digital sign-up share, monthly",
    reviewOn: "2026-12-31", recordedOn: "2026-01-12",
    recordedByRole: "General manager", result: null, learned: "",
    reviewedOn: null },
  { id: "dc-006", type: "budget", title: "Overtime budget cut in operations",
    expected: "Overtime hours down a quarter with no rise in errors.",
    measure: "Overtime hours; posting errors", reviewOn: "2026-09-30",
    recordedOn: "2026-02-02", recordedByRole: "Finance officer",
    result: "not-met", learned: "Hours fell but errors rose; the cut was " +
      "reversed in two teams.", reviewedOn: "2026-10-06" },
  { id: "dc-007", type: "hire", title: "Open a compliance analyst position",
    expected: "Overdue reviews under 5 within 90 days of joining.",
    measure: "Open review count, compliance report",
    reviewOn: "2026-11-15", recordedOn: "2026-06-30",
    recordedByRole: "General manager", result: null, learned: "",
    reviewedOn: null },
];

/** HR-owned inputs for the retention indicators (demo inputs). */
export const RETENTION_SEED: Readonly<Record<string, { absenceDays: number;
  absenceDaysBefore: number; sickDays: number; overtime: number[];
  lastGradeChangeOn: string | null }>> = {
  "emp-005": { absenceDays: 9, absenceDaysBefore: 3, sickDays: 6,
    overtime: [10, 14, 22], lastGradeChangeOn: "2019-01-01" },
  "emp-012": { absenceDays: 2, absenceDaysBefore: 2, sickDays: 0,
    overtime: [4, 5, 5], lastGradeChangeOn: "2018-06-01" },
  "emp-017": { absenceDays: 7, absenceDaysBefore: 2, sickDays: 3,
    overtime: [12, 18, 26], lastGradeChangeOn: "2020-03-01" },
  "emp-022": { absenceDays: 1, absenceDaysBefore: 2, sickDays: 0,
    overtime: [0, 0, 0], lastGradeChangeOn: "2017-01-01" },
  "emp-015": { absenceDays: 6, absenceDaysBefore: 2, sickDays: 4,
    overtime: [6, 8, 9], lastGradeChangeOn: "2023-07-01" },
};

export const ALUMNI_SEED: readonly Alumnus[] = [
  { id: "al-001", name: "Rania Khoury", lastJobKey: "relationship-officer",
    lastJobText: "Relationship officer", departmentId: "dept-corp",
    leftOn: "2025-08-31", consent: { on: "2025-08-20",
      wording: "I agree to be contacted about future openings.",
      withdrawnOn: null } },
  { id: "al-002", name: "Omar Haddad", lastJobKey: "credit-analyst",
    lastJobText: "Credit analyst", departmentId: "dept-credit",
    leftOn: "2024-12-31", consent: { on: "2024-12-12",
      wording: "I agree to be contacted about future openings.",
      withdrawnOn: null } },
  { id: "al-003", name: "Priya Nair", lastJobKey: "operations-officer",
    lastJobText: "Operations officer", departmentId: "dept-ops",
    leftOn: "2025-04-30", consent: { on: "2025-04-18",
      wording: "I agree to be contacted about future openings.",
      withdrawnOn: "2026-02-10" } },
  { id: "al-004", name: "Tariq Mansoor", lastJobKey: "relationship-manager",
    lastJobText: "Relationship manager", departmentId: "dept-corp",
    leftOn: "2025-11-30", consent: { on: "2025-11-14",
      wording: "I agree to be contacted about future openings.",
      withdrawnOn: null } },
  { id: "al-005", name: "Leila Saeed", lastJobKey: "teller",
    lastJobText: "Teller", departmentId: "dept-retail",
    leftOn: "2024-07-15", consent: null },
  { id: "al-006", name: "Jonas Becker", lastJobKey: "systems-engineer",
    lastJobText: "Systems engineer", departmentId: "dept-it",
    leftOn: "2026-01-31", consent: { on: "2026-01-20",
      wording: "I agree to be contacted about future openings.",
      withdrawnOn: null } },
];

export const ALUMNI_CONSENT = "I agree that the company keeps my name, my " +
  "last role and my contact details to tell me about future openings. " +
  "The company does not look me up elsewhere. I can withdraw by asking HR.";

/* ESG: declared home areas (employee-declared, held by HR) */
const AD = ["Khalifa City", "Al Reem Island", "Mohammed bin Zayed City",
  "Al Khalidiya", "Yas Island", "Musaffah", "Saadiyat Island", "Al Raha"];
const AL_AIN = ["Al Ain city centre", "Al Jimi", "Zakhir"];

const HOME: readonly string[] = [
  "Al Khalidiya", "Khalifa City", "Al Ain city centre", "Al Jimi",
  "Al Ain city centre", "Zakhir", "Al Ain city centre", "Al Jimi",
  "Zakhir", "Al Ain city centre", "Al Reem Island", "Musaffah",
  "Al Raha", "Khalifa City", "Yas Island", "Mohammed bin Zayed City",
  "Musaffah", "Musaffah", "Khalifa City", "Al Reem Island", "Yas Island",
  "Saadiyat Island", "Al Raha", "Al Khalidiya", "Musaffah", "Khalifa City",
  "Mohammed bin Zayed City", "Al Reem Island", "Al Raha", "Khalifa City",
  "Al Khalidiya"];

/** Home area declared by each person, by roster order (emp-001..031). */
export const homeAreaOf = (employeeId: string): string | null => {
  const n = Number(employeeId.replace("emp-", ""));
  return Number.isInteger(n) && n >= 1 ? (HOME[n - 1] ?? null) : null;
};

/** Remote days a year by department (demo policy: one day a week at
 * head office, none in branches). */
export const REMOTE_DAYS_OF_DEPT: Readonly<Record<string, number>> = {
  "dept-retail": 0, "dept-exec": 24, "dept-corp": 48, "dept-ops": 24,
  "dept-credit": 48, "dept-compliance": 48, "dept-fin": 48, "dept-hr": 48,
  "dept-it": 48,
};

const DEMO_SOURCE = "Demo entry (fictional). Replace with the company's " +
  "own source before use.";

export const DISTANCE_SEED: readonly DistanceBand[] = [
  ...AD.map((area, i) => ({ area, km: [14, 8, 22, 6, 16, 18, 12, 24][i]!,
    source: DEMO_SOURCE })),
  ...AL_AIN.map((area, i) => ({ area, km: [5, 9, 12][i]!,
    source: DEMO_SOURCE })),
];

/** Leave and public holiday days a year taken off the 260 (an entry). */
export const ESG_LEAVE_DAYS = { days: 30, source: DEMO_SOURCE };

export const FACTOR_SEED: Factor = { mode: "Car", kgPerKm: 0.2,
  source: DEMO_SOURCE };

/** Data room: documents entered by finance (the product computes none). */
export interface RoomDocSeed { id: string; section: string; title: string;
  enteredBy: string; enteredOn: string; fileName: string; pages: number;
  summary: string[] }

export const ROOM_SECTIONS: readonly string[] = ["Contracts",
  "Grants and vesting", "People and pay", "Policies"];

export const ROOM_SEED: readonly RoomDocSeed[] = [
  { id: "rd-001", section: "Contracts", title: "Master services agreement, " +
    "payments platform", enteredBy: "Finance officer", enteredOn: "2026-09-02",
    fileName: "msa-payments-platform.pdf", pages: 2,
    summary: ["Parties: the company and its platform supplier (fictional)",
      "Term: three years from signing", "Entered by finance as a record"] },
  { id: "rd-002", section: "Contracts", title: "Office lease, head office",
    enteredBy: "Finance officer", enteredOn: "2026-08-14",
    fileName: "lease-head-office.pdf", pages: 2,
    summary: ["Landlord and tenant (fictional)", "Term: five years",
      "Break clause at year three"] },
  { id: "rd-003", section: "Grants and vesting",
    title: "Long-term incentive: grant and vesting record",
    enteredBy: "Finance officer", enteredOn: "2026-09-20",
    fileName: "lti-grants-vesting.pdf", pages: 2,
    summary: ["A record entered by finance from the signed grant letters",
      "The product does not compute grants or vesting",
      "Amounts are shown only when amounts are shown"] },
  { id: "rd-004", section: "People and pay",
    title: "Headcount and payroll evidence, October",
    enteredBy: "HR manager", enteredOn: "2026-10-27",
    fileName: "headcount-payroll-october.pdf", pages: 2,
    get summary() {
      return ["Headcount on the run and employed today",
        `Net, gross and the ${salaryFile()}, from the pay run`,
        "Prepared from the same figures as the pay run screens"];
    } },
  { id: "rd-005", section: "People and pay",
    title: "End-of-service liability, as at the demo day",
    enteredBy: "Finance officer", enteredOn: "2026-10-27",
    fileName: "gratuity-liability.pdf", pages: 1,
    summary: ["From the payroll engine's own gratuity rules",
      "Read only; not typed by anyone"] },
  { id: "rd-006", section: "Policies", title: "Code of conduct",
    enteredBy: "HR manager", enteredOn: "2026-07-01",
    fileName: "code-of-conduct.pdf", pages: 2,
    summary: ["From the policy library", "Version 4"] },
  { id: "rd-007", section: "Policies", title: "Anti-bribery policy",
    enteredBy: "HR manager", enteredOn: "2026-07-01",
    fileName: "anti-bribery-policy.pdf", pages: 2,
    summary: ["From the policy library", "Version 3"] },
];

export const LINK_HOURS = 72;

/** Whistleblower categories (spec idea 4). */
export const WHISTLE_CATEGORIES: readonly { id: string; label: string }[] = [
  { id: "harassment", label: "Harassment" },
  { id: "bribery", label: "Bribery" },
  { id: "safety", label: "Safety" },
  { id: "fraud", label: "Fraud" },
  { id: "other", label: "Something else" },
];

export const WHISTLE_DEMO_NOTICE =
  "Demo: anonymity is not implemented in this build";
