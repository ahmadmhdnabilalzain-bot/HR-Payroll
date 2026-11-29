import { fils, formatAed, type Fils } from "@payroll/engine";
import { AS_OF } from "./calendar";
import { managerIdFor, jobTitleText, shortDateText } from "./wp3";
import type { DemoCompany, DemoEmployee } from "./types";
import { EXPENSE_LIMIT } from "./wp9";
import { OKR_ITEM_OWNERS } from "./okr";
import {
  IT_FIELD_TEXT,
  IT_ITEM_OWNERS,
  IT_TEMPLATES,
  IT_WHO_SIGNS,
  itCheckSteps,
  itConditionText,
  itOptions,
  type ItField,
  type ItRequestType,
} from "./wpg-it";
import { FLEET_ITEM_OWNERS } from "./wpg-fleet";
import { GOV_ITEM_OWNERS } from "./intel-governance-owners";
import { DEMO_BANK, activeWorkforce, jobLabel } from "./workforce";

/**
 * Who signs what (owner's verdict, items 10, 11 and 11b): every request
 * type has a fixed, ordered chain of signing steps by ROLE. The person
 * behind each role comes from the people data (the HR manager, the
 * General manager, the requester's line manager from reports-to), so
 * nobody ever picks who signs. Letter templates with placeholders, the
 * drop-down lists the requester chooses from, and the requester's own
 * record (prefilled, nothing typed) live here too. FICTIONAL: the bank
 * list holds invented names only; nothing here moves money.
 */

/* ---------------------------------------------------------------- *
 * Roles and the table
 * ---------------------------------------------------------------- */

export type SignRole = "hr" | "hr-officer" | "gm" | "deputy" |
  "line-manager" | "it" | "it-officer";

export const SIGN_ROLES: readonly SignRole[] = ["line-manager", "hr",
  "hr-officer", "gm", "deputy", "it", "it-officer"];

export const SIGN_ROLE_TEXT: Record<SignRole, string> = {
  hr: "HR manager", "hr-officer": "HR officer", gm: "General manager",
  get deputy() { return `${jobLabel("head-of-corporate")} (deputy)`; },
  "line-manager": "Line manager", it: "IT manager",
  "it-officer": "Systems engineer" };

/** Who stands in when a role's holder is away (by role, never a name). */
export const DELEGATE_OF: Record<SignRole, SignRole> = {
  hr: "hr-officer", "hr-officer": "hr", gm: "deputy", deputy: "gm",
  "line-manager": "hr", it: "it-officer", "it-officer": "it" };

/** Roles that may never see pay (owner's verdict: IT sees no pay). */
export const NO_PAY_ROLES: readonly SignRole[] = ["line-manager", "it",
  "it-officer"];

export type RequestTypeId = "salary-certificate" | "employment-proof" |
  "bank-letter" | "visa-letter" | "noc" | "experience" | "address-proof" |
  "access" | "leave" | "expense" | "hiring" | ItRequestType;

export type RequestGroup = "letters" | "access" | "time" | "money" |
  "hiring" | "it";

export const REQUEST_GROUP_TEXT: Record<RequestGroup, string> = {
  letters: "Letters", access: "Access and roles", time: "Time off",
  money: "Money", hiring: "Hiring", it: "IT and equipment" };

export interface SignStepRule {
  role: SignRole;
  /** Working days this step is expected to take. */
  turnaroundDays: number;
  /** The step applies only above this amount (expense claims). */
  onlyAbove: Fils | null;
}

export interface WhoSignsRow {
  type: RequestTypeId;
  label: string;
  group: RequestGroup;
  steps: SignStepRule[];
  /** Plain words for the decision each step makes. */
  verb: "sign off" | "book";
  /** Who owns the item (acts on it, chases it); never a name. */
  owner: SignRole;
  /** Who sees it as "being handled", with no action of their own. */
  informed: SignRole[];
  /** Working days from sending to ready (the service level). */
  slaDays: number;
}

const st = (role: SignRole, turnaroundDays = 1,
  onlyAbove: Fils | null = null): SignStepRule =>
  ({ role, turnaroundDays, onlyAbove });

/** The table, in the order Setup shows it. */
export const WHO_SIGNS: readonly WhoSignsRow[] = [
  { type: "salary-certificate", label: "Salary certificate",
    group: "letters", owner: "hr", informed: ["gm"], slaDays: 2,
    verb: "sign off", steps: [st("hr"), st("gm")] },
  { type: "employment-proof", label: "Proof of employment",
    group: "letters", owner: "hr", informed: [], slaDays: 1,
    verb: "sign off", steps: [st("hr")] },
  { type: "bank-letter", label: "Bank letter", group: "letters",
    owner: "hr", informed: [], slaDays: 1,
    verb: "sign off", steps: [st("hr")] },
  { type: "visa-letter", label: "Visa or embassy letter",
    group: "letters", owner: "hr", informed: ["gm"], slaDays: 2,
    verb: "sign off", steps: [st("hr"), st("gm")] },
  { type: "noc", label: "No-objection letter", group: "letters",
    owner: "hr", informed: ["gm"], slaDays: 2,
    verb: "sign off", steps: [st("hr"), st("gm")] },
  { type: "experience", label: "Experience letter", group: "letters",
    owner: "hr", informed: [], slaDays: 1,
    verb: "sign off", steps: [st("hr")] },
  { type: "address-proof", label: "Proof of address", group: "letters",
    owner: "hr", informed: [], slaDays: 1,
    verb: "sign off", steps: [st("hr")] },
  { type: "access", label: "Access or a role change", group: "access",
    owner: "it", informed: ["hr", "line-manager"], slaDays: 3,
    verb: "sign off", steps: [st("line-manager"), st("hr"), st("it")] },
  { type: "leave", label: "Time off", group: "time",
    owner: "line-manager", informed: ["hr"], slaDays: 2, verb: "sign off",
    steps: [st("line-manager"), st("hr")] },
  { type: "expense", label: "Expense claim", group: "money",
    owner: "line-manager", informed: ["hr"], slaDays: 3,
    verb: "sign off", steps: [st("line-manager"), st("hr"),
      st("gm", 1, EXPENSE_LIMIT)] },
  { type: "hiring", label: "Hiring request", group: "hiring",
    owner: "hr", informed: ["gm"], slaDays: 4,
    verb: "sign off", steps: [st("hr", 2), st("gm", 2)] },
  ...IT_WHO_SIGNS,
];

/**
 * Items that are not requests, and who owns them (the GM sees these as
 * "HR is handling", never as an action of his own).
 */
export interface ItemOwner { item: string; label: string; owner: SignRole;
  informed: SignRole[]; slaDays: number }

export const ITEM_OWNERS: readonly ItemOwner[] = [
  { item: "visa-expiry", label: "Residence visa near expiry", owner: "hr",
    informed: ["gm"], slaDays: 10 },
  { item: "emirates-id-expiry", label: "Emirates ID near expiry",
    owner: "hr", informed: [], slaDays: 10 },
  { item: "passport-expiry", label: "Passport near expiry", owner: "hr",
    informed: [], slaDays: 10 },
  { item: "insurance-expiry", label: "Medical insurance near expiry",
    owner: "hr", informed: ["gm"], slaDays: 5 },
  { item: "probation-end", label: "Probation ending", owner:
    "line-manager", informed: ["hr"], slaDays: 5 },
  { item: "warning", label: "Warning letter", owner: "hr",
    informed: ["line-manager"], slaDays: 3 },
  { item: "pay-run", label: "Monthly pay run", owner: "hr",
    informed: ["gm"], slaDays: 2 },
  ...IT_ITEM_OWNERS,
  ...FLEET_ITEM_OWNERS,
  ...OKR_ITEM_OWNERS,
  ...GOV_ITEM_OWNERS,
];

export const whoSignsRow = (type: RequestTypeId): WhoSignsRow => {
  const r = WHO_SIGNS.find((x) => x.type === type);
  if (r === undefined) throw new Error(`DEMO_NO_SIGNING_ROW: ${type}`);
  return r;
};

/* ---------------------------------------------------------------- *
 * Resolving a chain for one person
 * ---------------------------------------------------------------- */

const active = (c: DemoCompany): DemoEmployee[] =>
  c.employees.filter((e) => e.leavingDate === null || e.leavingDate > AS_OF);

const byJob = (c: DemoCompany, job: string): string | null =>
  active(c).find((e) => e.jobKey === job)?.id ?? null;

/** The person who holds a role for this requester, or null (nobody). */
export function holderOf(c: DemoCompany, role: SignRole,
  subjectId: string): string | null {
  switch (role) {
    case "hr": return byJob(c, "hr-manager");
    case "hr-officer": return byJob(c, "hr-officer");
    case "gm": return byJob(c, "general-manager");
    case "it": return byJob(c, "it-manager");
    case "it-officer": return byJob(c, "systems-engineer");
    case "deputy": return active(c).filter((e) =>
      e.jobKey !== "general-manager").sort((a, b) => b.grade - a.grade ||
      a.id.localeCompare(b.id))[0]?.id ?? null;
    case "line-manager": {
      const e = c.employees.find((x) => x.id === subjectId);
      return e === undefined ? null : managerIdFor(c.employees, e);
    }
  }
}

export interface ChainStep {
  order: number;
  role: SignRole;
  roleText: string;
  personId: string;
  name: string;
  title: string;
  /** Who signs if this person is away (by role). */
  delegateRole: SignRole;
  delegateId: string | null;
  delegateName: string | null;
  turnaroundDays: number;
  /** Set when the role's holder could not sign (absent or the subject). */
  standIn: string | null;
  /** "Only above AED 1,000.00", or null. */
  condition: string | null;
}

export interface Chain {
  type: RequestTypeId;
  steps: ChainStep[];
  /** A step that resolves to nobody, in plain words. Never silent. */
  warnings: string[];
  workingDays: number;
}

const nameOf = (c: DemoCompany, id: string): string =>
  c.employees.find((e) => e.id === id)?.fullName ?? id;
const titleOf = (c: DemoCompany, id: string): string => {
  const e = c.employees.find((x) => x.id === id);
  return e === undefined ? "" : jobTitleText(e.jobKey);
};

/**
 * The resolved chain: each step's holder, never the requester (their
 * delegate stands in), consecutive repeats of one person collapsed, and
 * a warning for any step that resolves to nobody. `amount` drops a step
 * whose `onlyAbove` is not passed; without it the step stays, with its
 * condition in words.
 */
export function resolveChain(c: DemoCompany, type: RequestTypeId,
  subjectId: string, opts: { steps?: readonly SignStepRule[];
    amount?: Fils } = {}): Chain {
  const rules = opts.steps ?? whoSignsRow(type).steps;
  const out: ChainStep[] = [];
  const warnings: string[] = [];
  for (const r of rules) {
    if (r.onlyAbove !== null && opts.amount !== undefined &&
      opts.amount <= r.onlyAbove) continue;
    const delegateRole = DELEGATE_OF[r.role];
    const holder = holderOf(c, r.role, subjectId);
    const delegate = holderOf(c, delegateRole, subjectId);
    let personId = holder;
    let standIn: string | null = null;
    if (holder === null || holder === subjectId) {
      personId = delegate !== subjectId ? delegate : null;
      standIn = holder === null
        ? `No ${SIGN_ROLE_TEXT[r.role].toLowerCase()} for this person`
        : `The ${SIGN_ROLE_TEXT[r.role]} does not sign their own request`;
    }
    if (personId === null) {
      warnings.push(`${SIGN_ROLE_TEXT[r.role]}: nobody holds this role ` +
        "for this person, and the stand-in cannot sign either.");
      continue;
    }
    if (out.at(-1)?.personId === personId) continue;
    const d = delegate === null || delegate === personId ||
      delegate === subjectId ? null : delegate;
    out.push({ order: out.length + 1, role: r.role,
      roleText: SIGN_ROLE_TEXT[r.role], personId,
      name: nameOf(c, personId), title: titleOf(c, personId),
      delegateRole, delegateId: d,
      delegateName: d === null ? null : nameOf(c, d),
      turnaroundDays: r.turnaroundDays, standIn,
      condition: r.onlyAbove === null || opts.amount !== undefined ? null
        : itConditionText(type, r.onlyAbove) ??
          `only above ${formatAed(r.onlyAbove)}` });
  }
  if (out.length === 0) warnings.push("Nobody can sign this request.");
  return { type, steps: out, warnings,
    workingDays: out.filter((s) => s.condition === null)
      .reduce((n, s) => n + s.turnaroundDays, 0) };
}

/** "Goes to Fatima Al Ketbi, then Khalid Al Nuaimi · about 2 working
 * days". */
export function chainText(ch: Chain): string {
  if (ch.steps.length === 0) return "Nobody can sign this yet";
  const names = ch.steps.map((s) => s.condition === null ? s.name
    : `${s.name} (${s.condition})`);
  const days = ch.workingDays;
  return `Goes to ${names.join(", then ")} · about ${days} working ` +
    (days === 1 ? "day" : "days");
}

/**
 * A change to the table, checked: one to four steps, no role twice in
 * a row, and a letter that shows pay never goes to a line manager or IT
 * (they may not see pay). Returns the error sentence or null.
 */
export function checkSteps(type: RequestTypeId,
  steps: readonly SignStepRule[], showsPay: boolean): string | null {
  if (steps.length === 0) return "A request needs at least one step.";
  if (steps.length > 4) return "Four steps at most.";
  for (let i = 1; i < steps.length; i++) {
    if (steps[i]!.role === steps[i - 1]!.role) {
      return "The same role cannot sign twice in a row.";
    }
  }
  if (showsPay && steps.some((s) => NO_PAY_ROLES.includes(s.role))) {
    return "This letter shows pay, so a line manager or IT cannot sign it.";
  }
  if (steps.some((s) => s.turnaroundDays < 1 || s.turnaroundDays > 10)) {
    return "Each step takes 1 to 10 working days.";
  }
  if (type === "expense" && steps[0]?.role !== "line-manager") {
    return "An expense claim starts with the line manager.";
  }
  return itCheckSteps(type, steps);
}

/* ---------------------------------------------------------------- *
 * Drop-down lists (the requester chooses, never types)
 * ---------------------------------------------------------------- */

/** Embassies and consulates in Abu Dhabi (UAE only). */
export const EMBASSIES: readonly string[] = [
  "Embassy of France, Abu Dhabi",
  "Embassy of Germany, Abu Dhabi",
  "Embassy of Italy, Abu Dhabi",
  "Embassy of Spain, Abu Dhabi",
  "Embassy of the Netherlands, Abu Dhabi",
  "Embassy of Switzerland, Abu Dhabi",
  "British Embassy, Abu Dhabi",
  "Embassy of the United States, Abu Dhabi",
  "Embassy of Canada, Abu Dhabi",
  "Embassy of Japan, Abu Dhabi",
];

/** Banks for bank letters: invented names only. */
export const BANKS = (): readonly string[] => [
  activeWorkforce().seed.id === "default" ? DEMO_BANK.name
    : "Marina Demo Bank",
  "Al Waha Demo Bank",
  "Sahil Demo Bank",
  "Qasr Demo Bank",
  "Falaj Demo Finance",
];

export const ADDRESSEES: readonly string[] = [
  "To whom it may concern",
  "The landlord or letting agent",
  "The school",
  "The utility provider",
  "The future employer",
];

export const ACCESS_SYSTEMS: readonly string[] = [
  "Core banking (read only)", "Payments desk", "Branch cash system",
  "Credit workflow", "Shared drive: operations", "MubinFlow: team leave",
];

export const ACCESS_LEVELS: readonly string[] = [
  "View", "Prepare", "Sign off", "Remove my access",
];

export type AskField = "purpose" | "embassy" | "bank" | "addressee" |
  "system" | "level" | ItField;

export const ASK_FIELD_TEXT: Record<AskField, string> = {
  purpose: "What it is for", embassy: "Embassy", bank: "Bank",
  addressee: "Addressed to", system: "System", level: "Access needed",
  ...IT_FIELD_TEXT };

export const PURPOSES: Record<string, readonly string[]> = {
  "salary-certificate": ["Personal loan", "Credit card",
    "Tenancy contract", "Car finance", "Family visa sponsorship"],
  "employment-proof": ["Tenancy contract", "School enrolment",
    "Club membership", "Driving licence", "Utility connection"],
  "bank-letter": ["Opening an account", "Salary transfer",
    "Personal loan", "Credit card", "Mortgage"],
  "visa-letter": ["Tourist visa", "Business visit", "Family visit",
    "Transit visa"],
  noc: ["Travel abroad", "Part-time study", "Driving licence",
    "Family sponsorship"],
  experience: ["New job application", "Further study",
    "Professional body membership"],
  "address-proof": ["Tenancy registration", "Utility connection",
    "School enrolment", "Bank account"],
  access: ["New duties", "Covering a colleague", "Role change",
    "No longer needed"],
};

/** The list behind one drop-down for one request type. */
export function optionsFor(field: AskField, type: string): string[] {
  switch (field) {
    case "embassy": return [...EMBASSIES];
    case "bank": return [...BANKS()];
    case "addressee": return [...ADDRESSEES];
    case "system": return [...ACCESS_SYSTEMS];
    case "level": return [...ACCESS_LEVELS];
    case "purpose": return [...(PURPOSES[type] ?? PURPOSES["noc"]!)];
    default: return itOptions(field, type);
  }
}

/* ---------------------------------------------------------------- *
 * The requester's record (prefilled; nothing typed)
 * ---------------------------------------------------------------- */

const NATIONALITY: Record<string, string> = { AE: "Emirati",
  JO: "Jordanian", PH: "Filipino", PK: "Pakistani", IN: "Indian",
  EG: "Egyptian", GB: "British", LB: "Lebanese", BD: "Bangladeshi",
  LK: "Sri Lankan", KE: "Kenyan" };

export interface RequesterRecord {
  employeeId: string;
  name: string;
  number: string;
  jobTitle: string;
  grade: string;
  joiningDate: string;
  nationality: string;
  /** Masked: only the last two characters show. */
  passport: string;
  emiratesId: string;
  /** Basic plus allowances as in the contract (only where allowed). */
  monthlySalary: Fils;
}

const contractSalary = (e: DemoEmployee): Fils => fils(e.basicMonthly +
  e.allowances.reduce((n, a) => n + a.monthly, 0n));

export function requesterRecord(c: DemoCompany, employeeId: string)
  : RequesterRecord {
  const e = c.employees.find((x) => x.id === employeeId);
  if (e === undefined) throw new Error(`DEMO_NO_EMPLOYEE: ${employeeId}`);
  const doc = c.documents.find((d) => d.employeeId === e.id &&
    d.kind === "passport");
  const n = e.number.replace(/\D/g, "").slice(-2).padStart(2, "0");
  return { employeeId: e.id, name: e.fullName, number: e.number,
    jobTitle: jobTitleText(e.jobKey), grade: `Grade ${e.grade}`,
    joiningDate: shortDateText(e.joiningDate),
    nationality: NATIONALITY[e.nationality] ?? e.nationality,
    passport: doc?.number.masked ?? `DEMO-P-****${n}`,
    emiratesId: e.emiratesId.masked, monthlySalary: contractSalary(e) };
}

/* ---------------------------------------------------------------- *
 * Templates with placeholders
 * ---------------------------------------------------------------- */

export const PLACEHOLDERS = ["employee name", "employee number",
  "job title", "grade", "joining date", "nationality", "passport",
  "emirates id", "salary", "addressee", "purpose", "company",
  "issue date"] as const;
export type Placeholder = (typeof PLACEHOLDERS)[number];

export type Letterhead = "head-office" | "plain";
export const LETTERHEAD_TEXT: Record<Letterhead, string> = {
  "head-office": "Head office letterhead", plain: "Plain, name only" };

export type Audience = "everyone" | "confirmed";
export const AUDIENCE_TEXT: Record<Audience, string> = {
  everyone: "Everyone on the staff list",
  confirmed: "Staff past probation" };

export interface RequestTemplate {
  id: string;
  name: string;
  group: RequestGroup;
  /** The row of the who-signs table this template's chain comes from. */
  signing: RequestTypeId;
  /** Paragraphs split by a blank line; placeholders in braces. */
  body: string;
  letterhead: Letterhead;
  /** The drop-downs the requester fills, in order. */
  fields: AskField[];
  /** May the letter show pay ({salary})? Only with no line manager/IT. */
  showsPay: boolean;
  audience: Audience;
  /** Null: the chain's own working days. */
  turnaroundDays: number | null;
  published: boolean;
  /** One line on the catalogue card. */
  summary: string;
}

const tpl = (id: RequestTypeId, name: string, summary: string,
  fields: AskField[], body: string, showsPay = false,
  audience: Audience = "everyone"): RequestTemplate => ({
  id: `tpl-${id}`, name, group: whoSignsRow(id).group, signing: id, body,
  letterhead: id === "access" ? "plain" : "head-office", fields, showsPay,
  audience, turnaroundDays: null, published: true, summary });

const ISSUED = "This letter is issued by the company on request.";

export const REQUEST_TEMPLATES: readonly RequestTemplate[] = [
  tpl("salary-certificate", "Salary certificate",
    "Your monthly salary and job, for a bank or landlord.",
    ["purpose", "addressee"],
    "This letter confirms that {employee name}, employee number " +
    "{employee number}, has worked at {company} since {joining date} " +
    "as {job title}, {grade}.\n\nTheir monthly salary under the " +
    "employment contract is {salary}.\n\nPurpose: {purpose}. " + ISSUED,
    true, "confirmed"),
  tpl("employment-proof", "Proof of employment",
    "That you work here, with your job and joining date.",
    ["purpose", "addressee"],
    "This letter confirms that {employee name}, {nationality}, " +
    "Emirates ID {emirates id}, works at {company} as {job title} " +
    "and has done so since {joining date}.\n\nPurpose: {purpose}. " +
    ISSUED),
  tpl("bank-letter", "Bank letter",
    "For a bank: your job, joining date and salary.",
    ["bank", "purpose"],
    "{employee name}, employee number {employee number}, works at " +
    "{company} as {job title} since {joining date}, on a monthly " +
    "salary of {salary} under the employment contract.\n\nPurpose: " +
    "{purpose}. " + ISSUED, true, "confirmed"),
  tpl("visa-letter", "Visa or embassy letter",
    "For an embassy, with your passport and job.",
    ["embassy", "purpose"],
    "{employee name}, a {nationality} national holding passport " +
    "{passport}, works at {company} as {job title} since " +
    "{joining date}.\n\nThe company has no objection to this trip and " +
    "expects {employee name} back at work after it. This letter is " +
    "issued for the purpose stated: {purpose}."),
  tpl("noc", "No-objection letter",
    "The company has no objection, for the purpose you pick.",
    ["purpose", "addressee"],
    "{company} has no objection to {employee name}, {job title}, " +
    "employee number {employee number}, for the purpose stated: " +
    "{purpose}.\n\nThis letter commits the company to nothing else. " +
    ISSUED),
  tpl("experience", "Experience letter",
    "Your job and how long you have worked here.",
    ["purpose", "addressee"],
    "This letter confirms that {employee name} has worked at {company} " +
    "as {job title}, {grade}, from {joining date} to the date of this " +
    "letter.\n\nPurpose: {purpose}. " + ISSUED),
  tpl("address-proof", "Proof of address",
    "Your name and Emirates ID with the company address.",
    ["purpose", "addressee"],
    "This letter confirms that {employee name}, Emirates ID " +
    "{emirates id}, works at {company}, Abu Dhabi, as {job title}.\n\n" +
    "Purpose: {purpose}. " + ISSUED),
  tpl("access", "Access or a role change",
    "Ask for access to a system, or a different role.",
    ["system", "level", "purpose"],
    "{employee name}, {job title}, asks for this access for: " +
    "{purpose}."),
  ...IT_TEMPLATES,
];

export type Segment = { kind: "text"; text: string } |
  { kind: "field"; key: Placeholder };

const FIELD_RE = /\{([a-z ]+)\}/g;
const isPlaceholder = (k: string): k is Placeholder =>
  (PLACEHOLDERS as readonly string[]).includes(k);

/** One paragraph's text and placeholders, in order. */
export function segmentsOf(paragraph: string): Segment[] {
  const out: Segment[] = [];
  let at = 0;
  for (const m of paragraph.matchAll(FIELD_RE)) {
    const i = m.index;
    if (i > at) out.push({ kind: "text", text: paragraph.slice(at, i) });
    const k = m[1]!;
    out.push(isPlaceholder(k) ? { kind: "field", key: k }
      : { kind: "text", text: m[0] });
    at = i + m[0].length;
  }
  if (at < paragraph.length) {
    out.push({ kind: "text", text: paragraph.slice(at) });
  }
  return out;
}

export const paragraphsOf = (body: string): Segment[][] =>
  body.split(/\n\s*\n/).map((p) => segmentsOf(p.trim()))
    .filter((p) => p.length > 0);

/**
 * A template checked before it is saved or published: a name, a body,
 * known placeholders only, {salary} only where pay is allowed, and a
 * chain that can show pay when the template does.
 */
export function checkTemplate(t: Pick<RequestTemplate, "name" | "body" |
  "showsPay" | "signing">, steps?: readonly SignStepRule[])
  : string | null {
  if (t.name.trim() === "") return "Give the template a name.";
  if (t.body.trim() === "") return "Write the letter's text.";
  const unknown = [...t.body.matchAll(FIELD_RE)].map((m) => m[1]!)
    .filter((k) => !isPlaceholder(k));
  if (unknown.length > 0) {
    return `Unknown placeholder: {${unknown[0]}}.`;
  }
  if (/\{salary\}/.test(t.body) && !t.showsPay) {
    return "This template may not show pay: remove {salary}.";
  }
  const rules = steps ?? whoSignsRow(t.signing).steps;
  if (t.showsPay && rules.some((s) => NO_PAY_ROLES.includes(s.role))) {
    return "A letter that shows pay cannot go to a line manager or IT.";
  }
  return null;
}

/** Placeholder values for one requester; {salary} is left to the
 * screen, which draws money itself (and masks it). */
export function placeholderValues(c: DemoCompany, r: RequesterRecord,
  choices: { purpose?: string; addressee?: string }, issuedOn: string)
  : Record<Exclude<Placeholder, "salary">, string> {
  return { "employee name": r.name, "employee number": r.number,
    "job title": r.jobTitle, grade: r.grade,
    "joining date": r.joiningDate, nationality: r.nationality,
    passport: r.passport, "emirates id": r.emiratesId,
    addressee: choices.addressee ?? "To whom it may concern",
    purpose: (choices.purpose ?? "").toLowerCase(),
    company: c.company.name, "issue date": shortDateText(issuedOn) };
}

/** The addressee a request's choices give ("Addressed to"). */
export function addresseeOf(choices: Partial<Record<AskField, string>>)
  : string {
  return choices.embassy ?? choices.bank ?? choices.addressee ??
    "To whom it may concern";
}
