/**
 * Seed data for the daily-work desk (apps/web/src/desk). FICTIONAL, for
 * the demo only. Every list here is the company's own entry, not a rule
 * of law: a step checklist, an agency's guarantee terms, the letter
 * kinds that go out on paper, the questions a tree asks. Nothing is
 * imported by the barrel; screens import this file by its own path
 * (`@payroll/demo-data/desk`).
 */

/** Who does a step of the landing checklist. */
export type LandingOwner = "hr" | "pro" | "it" | "manager" | "hire";

export const LANDING_OWNER_WORD: Record<LandingOwner, string> = {
  hr: "HR", pro: "PRO desk", it: "IT", manager: "Line manager",
  hire: "New joiner" };

export interface LandingStep {
  id: string;
  title: string;
  owner: LandingOwner;
  /** Days from the start date; negative is before the first day. */
  offset: number;
  /** Plain words on what the step is; the company's own list. */
  note: string;
}

/**
 * The company's soft-landing checklist for a new starter. The dates are
 * the company's own targets counted from the start date; no step says
 * what any authority requires, and the PRO files anything that goes to
 * an authority (LEDGER 24j).
 */
export const LANDING_STEPS: readonly LandingStep[] = [
  { id: "papers", title: "Collect the signed offer and personal papers",
    owner: "hr", offset: -14,
    note: "Copies of passport and photo, in the document store." },
  { id: "pro-case", title: "Open the PRO case for entry and residence",
    owner: "pro", offset: -10,
    note: "The PRO desk prepares the package and files it." },
  { id: "medical", title: "Book the medical appointment",
    owner: "pro", offset: -7,
    note: "The PRO desk gives the person the time and the place." },
  { id: "kit", title: "Prepare the laptop, access and desk",
    owner: "it", offset: -3,
    note: "Equipment is issued from the IT request list." },
  { id: "plan", title: "Write the first-week plan",
    owner: "manager", offset: -2,
    note: "Who to meet, what to read, the first small task." },
  { id: "welcome", title: "Welcome, building tour and team lunch",
    owner: "manager", offset: 0, note: "The first day, in person." },
  { id: "account", title: "Give salary account details",
    owner: "hire", offset: 3,
    note: "Entered by the person; HR checks the number." },
  { id: "eid", title: "Emirates ID appointment",
    owner: "pro", offset: 7,
    note: "The PRO desk books it and attends if the company does." },
  { id: "home", title: "Housing and schooling help from the company's " +
    "vendors", owner: "hr", offset: 10,
  note: "Introductions only; the vendors are the company's own." },
  { id: "visa", title: "Residence status confirmed on file",
    owner: "pro", offset: 14,
    note: "The PRO desk records the outcome and the dates." },
  { id: "buddy", title: "Thirty-day check-in with the line manager",
    owner: "manager", offset: 30, note: "What is going well, what is not." },
];

/** A starter who is not yet on the staff list (an accepted offer). */
export interface PlannedStarter {
  key: string;
  name: string;
  role: string;
  departmentId: string;
  managerId: string;
  startOn: string;
}

export const PLANNED_STARTERS: readonly PlannedStarter[] = [
  { key: "starter-1", name: "Hanan Al Qassimi", role: "Analyst",
    departmentId: "dept-credit", managerId: "emp-021",
    startOn: "2026-11-09" },
  { key: "starter-2", name: "Tariq Mansoor", role: "Operations officer",
    departmentId: "dept-ops", managerId: "emp-016",
    startOn: "2026-11-16" },
];

/** Steps already done before the demo opens (the earlier record). */
export const LANDING_DONE_SEED: Readonly<Record<string,
  readonly { stepId: string; on: string }[]>> = {
  "emp-009": [
    { stepId: "papers", on: "2026-09-18" },
    { stepId: "pro-case", on: "2026-09-24" },
    { stepId: "medical", on: "2026-09-28" },
    { stepId: "kit", on: "2026-10-02" },
    { stepId: "plan", on: "2026-10-02" },
    { stepId: "welcome", on: "2026-10-05" },
    { stepId: "account", on: "2026-10-08" },
    { stepId: "eid", on: "2026-10-13" }],
  "starter-1": [{ stepId: "papers", on: "2026-10-22" }],
  "starter-2": [{ stepId: "papers", on: "2026-10-20" }],
};

/** How long after the start date a person still counts as new. */
export const LANDING_WINDOW_DAYS = 60;

/** One agency's agreement, as the company entered it. */
export interface AgencyTerms {
  agency: string;
  /** The agreement's reference. */
  agreementRef: string;
  /** Days after the start date inside which a leaver is replaced or
   * credited, from the signed agreement. */
  guaranteeDays: number;
}

export const AGENCY_TERMS: readonly AgencyTerms[] = [
  { agency: "Falcon Search Partners", agreementRef: "AGR-2026-014",
    guaranteeDays: 90 },
  { agency: "Gulf Crest Staffing", agreementRef: "AGR-2025-031",
    guaranteeDays: 60 },
];

/** A placement the ledger does not hold. The fee follows the ledger's
 * own terms (8 percent of twelve months' basic); a person on the staff
 * list is read at their own basic, anyone else at `basicMonthly`. */
export interface ExtraPlacement {
  key: string;
  agency: string;
  /** The staff record, or null for someone no longer on the list. The
   * role is the staff record's when there is one. */
  employeeId: string | null;
  name: string;
  role: string;
  startOn: string;
  leftOn: string | null;
  /** Monthly basic in fils, for a person who is not on the staff list. */
  basicMonthly: bigint;
}

export const EXTRA_PLACEMENTS: readonly ExtraPlacement[] = [
  { key: "pl-emp-009", agency: "Falcon Search Partners",
    employeeId: "emp-009", name: "Kavya Iyer", role: "",
    startOn: "2026-10-05", leftOn: null, basicMonthly: 450_000n },
  { key: "pl-earlier-1", agency: "Gulf Crest Staffing", employeeId: null,
    name: "Rana Haddad", role: "Customer service officer",
    startOn: "2026-08-17", leftOn: "2026-10-12", basicMonthly: 520_000n },
];

/** Letter kinds the company sends on paper with a wet signature. */
export const WET_INK_KINDS: readonly string[] = ["salary-certificate",
  "noc"];

export type PaperStep = "printed" | "signed" | "stamped" | "sent" |
  "delivered";

export const PAPER_STEPS: readonly { id: PaperStep; word: string }[] = [
  { id: "printed", word: "Printed" }, { id: "signed", word: "Signed" },
  { id: "stamped", word: "Stamped" }, { id: "sent", word: "Sent" },
  { id: "delivered", word: "Delivered" }];

/** A sample paper job (the live ones come from signed letters). */
export interface PaperJob {
  id: string;
  title: string;
  employeeId: string;
  /** Where it goes, in the company's words. */
  destination: string;
  /** Who signs in ink, in role words. */
  signer: string;
  dueOn: string;
  /** Hand over by the office, or by a courier the company uses. */
  by: "hand" | "courier";
}

export const PAPER_JOBS: readonly PaperJob[] = [
  { id: "paper-1", title: "Salary certificate, original",
    employeeId: "emp-017", destination: "Embassy visa section",
    signer: "HR manager", dueOn: "2026-10-30", by: "courier" },
  { id: "paper-2", title: "No-objection letter, original",
    employeeId: "emp-019", destination: "Typing centre",
    signer: "General manager", dueOn: "2026-11-02", by: "hand" },
  { id: "paper-3", title: "Experience letter, original",
    employeeId: "emp-014", destination: "Former colleague's address",
    signer: "HR manager", dueOn: "2026-11-05", by: "courier" },
];

/** A tree: questions, each with answers that lead on or end. */
export interface TreeNode {
  id: string;
  /** The question, in plain words. */
  ask: string;
  options: readonly TreeOption[];
}

export type TreeEnd =
  | { kind: "leave"; leaveType: string }
  | { kind: "letter"; signing: string }
  | { kind: "words"; text: string; link: "me-requests" | "policies" |
    "time-off" | "none" };

export interface TreeOption {
  label: string;
  /** The next question, or where this answer ends. */
  next: string | null;
  end?: TreeEnd;
}

export interface Tree {
  id: string;
  title: string;
  /** Who is asking, in one line. */
  lede: string;
  start: string;
  nodes: readonly TreeNode[];
}

export const TREES: readonly Tree[] = [
  { id: "leave", title: "Which leave fits?",
    lede: "Answer two or three questions; the page names the leave type " +
      "and shows the company's own rule for it.",
    start: "why",
    nodes: [
      { id: "why", ask: "Why do you need time away?", options: [
        { label: "Rest or a holiday", next: null,
          end: { kind: "leave", leaveType: "lt-annual" } },
        { label: "I am unwell", next: "unwell" },
        { label: "A family event", next: "family" },
        { label: "Study or an exam", next: null,
          end: { kind: "leave", leaveType: "lt-study" } },
        { label: "None of these, and I accept it is unpaid",
          next: null, end: { kind: "leave", leaveType: "lt-unpaid" } }] },
      { id: "unwell", ask: "Is it you who is unwell?", options: [
        { label: "Yes", next: null,
          end: { kind: "leave", leaveType: "lt-sick" } },
        { label: "No, someone I care for", next: null,
          end: { kind: "words", link: "policies",
            text: "The company's policies say what applies when you " +
              "care for someone. Read them, then ask HR before you " +
              "book." } }] },
      { id: "family", ask: "Which family event?", options: [
        { label: "A birth", next: "birth" },
        { label: "A bereavement", next: null,
          end: { kind: "leave", leaveType: "lt-bereavement" } }] },
      { id: "birth", ask: "Are you the one giving birth?", options: [
        { label: "Yes", next: null,
          end: { kind: "leave", leaveType: "lt-maternity" } },
        { label: "No, I am the other parent", next: null,
          end: { kind: "leave", leaveType: "lt-parental" } }] },
    ] },
  { id: "letter", title: "Which letter do I ask for?",
    lede: "Pick what the letter is for; the page names the company's " +
      "letter and takes you to the request.",
    start: "for",
    nodes: [
      { id: "for", ask: "What is the letter for?", options: [
        { label: "To prove my job and pay to someone outside",
          next: null, end: { kind: "letter",
            signing: "salary-certificate" } },
        { label: "To say the company does not object to something " +
          "I plan", next: null,
        end: { kind: "letter", signing: "noc" } },
        { label: "Something else", next: null,
          end: { kind: "words", link: "me-requests",
            text: "Open your requests and look through the " +
              "catalogue; if no letter fits, ask HR." } }] },
    ] },
];
