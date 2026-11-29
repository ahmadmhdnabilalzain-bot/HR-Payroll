import { FAKE_EMPLOYER_ID, FAKE_ROUTING_CODE } from "./fake-ids";
import { DEMO_LABELS_AR } from "./labels-ar";
import { DEMO_LABELS_EN } from "./labels-en";
import {
  GRADE_BASIC,
  GRADE_TRANSPORT,
  STAFF,
  type StaffSeed,
} from "./roster-data";
import { CONSTRUCTION } from "./workforce-construction";
import { INSURER } from "./workforce-insurer";

/**
 * The active workforce: whose company the demo data describes
 * (tenant-configuration spec, steps 4 and 5). One process-wide
 * choice, as the tenant is one choice per page: `buildDemoCompany`
 * reads it, and so do the helpers that have no company in scope
 * (`jobTitleText`, the grade tables), so a company and its tables
 * can never disagree. The host sets it where it sets the tenant and
 * resets it to the default on teardown.
 *
 * What a workforce changes: the company's name and emirate (taken
 * from the tenant's identity, never typed here), the 31 people (names,
 * birth years, gender), the grade bands and allowances, and the words
 * of the department, job and site labels. What it keeps, on purpose:
 * every key. Slot `emp-001` is still the top of the house, `dept-ops`
 * is still where payments sit, `it-manager` is still the IT
 * persona; the derived modules look people up by those keys, so a key
 * is a position in the organisation and the words on it are the
 * client's. The case tags, grades and nationalities stay on their slots
 * for the same reason: every planted case lands on the same seat.
 */
/** "default" is the shipped demo company (the one every test before
 * tenants expects). */
export const WORKFORCE_IDS = ["default", "bank", "insurer",
  "construction"] as const;
export type WorkforceId = (typeof WORKFORCE_IDS)[number];

/**
 * The tenant words the demo text uses (the English ones, as in
 * `@payroll/tenant` `words`), carried with the identity the way `hq`
 * is. `theEmployer` is the client itself; `payrollBank` is the party
 * that receives the salary file and sends the statement. The two never
 * share a word (spec 2.3, 5.3).
 */
export interface DemoWords {
  theEmployer: string;
  TheEmployer: string;
  payrollBank: string;
  ThePayrollBank: string;
  salaryFile: string;
  SalaryFile: string;
  hq: string;
}

/** The shipped demo company's words: what a test with no tenant set
 * reads. A test pins that they equal the reference pack's words. */
export const SHIPPED_WORDS: DemoWords = {
  theEmployer: "the bank", TheEmployer: "The bank",
  payrollBank: "the bank", ThePayrollBank: "The bank",
  salaryFile: "salary file", SalaryFile: "Salary file",
  hq: "Head office",
};

/** Who the company is: from the tenant's identity. */
export interface WorkforceIdentity {
  name: string;
  nameAr: string;
  emirate: string;
  /** The tenant's word for its head office (`words.hq`). */
  hq?: string;
  /** The tenant's words; the shipped ones when absent. */
  words?: DemoWords;
}

export interface WorkforceSeed {
  id: WorkforceId;
  /** The company record's id (a fake one). */
  companyId: string;
  /** The 31 people, slot for slot (see the note above). */
  staff: readonly StaffSeed[];
  /** Basic pay floor by grade, in fils; the step is `BASIC_STEP`. */
  gradeBasic: Readonly<Record<number, bigint>>;
  /** Transport allowance by grade, in fils. */
  gradeTransport: Readonly<Record<number, bigint>>;
  /** English words for `dept.*`, `job.*` and `location.*` keys. */
  labels: Readonly<Record<string, string>>;
  /** The seed's own trade words (the shipped ones when absent). */
  terms?: Readonly<Partial<Record<"coreSystem" | "coreUpgrade", string>>>;
  /** True: the head office's place label is the tenant's own head
   * office word and emirate (the default keeps its shipped label). */
  placeHq: boolean;
}

/** The FICTIONAL bank: invented name and codes; it pays its own staff. */
export const DEMO_BANK = { id: "co-demo-bank", name: "Zarqan Demo Bank",
  nameAr: "بنك زرقان التجريبي", fictional: true as const,
  emirate: "Abu Dhabi" as string,
  employerId: FAKE_EMPLOYER_ID, bankRoutingCode: FAKE_ROUTING_CODE };

/** The shipped tables as they were at load: restored on a switch back. */
const BANK_BASIC: Record<number, bigint> = { ...GRADE_BASIC };
const BANK_TRANSPORT: Record<number, bigint> = { ...GRADE_TRANSPORT };
const BASE_EN: Record<string, string> = { ...DEMO_LABELS_EN };
const BASE_AR: Record<string, string> = { ...DEMO_LABELS_AR };

const SHIPPED: WorkforceSeed = { id: "default", companyId: DEMO_BANK.id,
  staff: STAFF,
  gradeBasic: BANK_BASIC, gradeTransport: BANK_TRANSPORT, labels: {},
  placeHq: false };

export interface ActiveWorkforce {
  seed: WorkforceSeed;
  identity: WorkforceIdentity;
  /** "acme-demo.test": the name without its last word. */
  emailDomain: string;
  /** "ZB": first letter of the first and last word of the name. */
  numberPrefix: string;
  /** "ZDB": the first letter of every word of the name. */
  initials: string;
  /** The words in force (the identity's, else the shipped ones). */
  words: DemoWords;
}

/** The name without its last word, as a host name ("Najma Demo
 * Insurance" is najma-demo.test); a one-word name stands alone. */
export function emailDomainOf(name: string): string {
  const w = name.toLowerCase().replace(/[^a-z ]/g, "").split(/\s+/)
    .filter((x) => x !== "");
  const keep = w.length > 1 ? w.slice(0, -1) : w;
  return `${keep.join("-")}.test`;
}

/** First letter of the first word and of the last ("Acme Demo
 * Holdings" is AH). */
export function numberPrefixOf(name: string): string {
  const w = name.toUpperCase().replace(/[^A-Z ]/g, "").split(/\s+/)
    .filter((x) => x !== "");
  return `${w[0]?.[0] ?? "X"}${w[w.length - 1]?.[0] ?? "X"}`;
}

/** Initials of every word ("Acme Demo Holdings" is ADH). */
export function initialsOf(name: string): string {
  const w = name.toUpperCase().replace(/[^A-Z ]/g, "").split(/\s+/)
    .filter((x) => x !== "");
  return w.map((x) => x.charAt(0)).join("") || "X";
}

/** A second client on the bank layer: the same people and departments,
 * and sites named by position, not by the shipped company's districts.
 * Nothing is invented about the client's real branches. */
const OTHER_BANK: WorkforceSeed = { ...SHIPPED, id: "bank",
  companyId: "co-demo-bank-client",
  labels: { "location.br-khalidiya": "Branch A",
    "location.br-al-ain": "Branch B" }, placeHq: true };

const SEEDS: ReadonlyMap<WorkforceId, WorkforceSeed> = new Map([
  ["default", SHIPPED], ["bank", OTHER_BANK], ["insurer", INSURER],
  ["construction", CONSTRUCTION],
]);
const SHIPPED_IDENTITY: WorkforceIdentity = { name: DEMO_BANK.name,
  nameAr: DEMO_BANK.nameAr, emirate: DEMO_BANK.emirate };

function describeOf(seed: WorkforceSeed, identity: WorkforceIdentity)
  : ActiveWorkforce {
  return { seed, identity, emailDomain: emailDomainOf(identity.name),
    numberPrefix: numberPrefixOf(identity.name),
    initials: initialsOf(identity.name),
    words: identity.words ?? SHIPPED_WORDS };
}

let active: ActiveWorkforce = describeOf(SHIPPED, SHIPPED_IDENTITY);

function replace(into: Record<number, bigint>,
  from: Readonly<Record<number, bigint>>): void {
  for (const k of Object.keys(into)) delete into[Number(k)];
  Object.assign(into, from);
}

/** Put the words and the grade tables of `a` in place, in place. */
function install(a: ActiveWorkforce): void {
  replace(GRADE_BASIC, a.seed.gradeBasic);
  replace(GRADE_TRANSPORT, a.seed.gradeTransport);
  const en = DEMO_LABELS_EN as Record<string, string>;
  const ar = DEMO_LABELS_AR as Record<string, string>;
  Object.assign(en, BASE_EN);
  Object.assign(ar, BASE_AR);
  const own: Record<string, string> = { ...a.seed.labels };
  if (a.seed.placeHq && a.identity.hq !== undefined) {
    own["location.hq-abu-dhabi"] = `${a.identity.hq}, ${a.identity.emirate}`;
  }
  // English stands in where no Arabic is written (and none is shown).
  for (const [k, v] of Object.entries(own)) { en[k] = v; ar[k] = v; }
  en["company.name"] = a.identity.name;
  ar["company.name"] = a.identity.nameAr;
}

/**
 * Make `id` the workforce, named by `identity` (the tenant's own).
 * Idempotent. The default with no identity is the shipped demo
 * company, byte for byte.
 */
export function activateWorkforce(id: WorkforceId,
  identity?: WorkforceIdentity): ActiveWorkforce {
  const seed = SEEDS.get(id);
  if (seed === undefined) throw new Error(`DEMO_NO_WORKFORCE: ${id}`);
  active = describeOf(seed, identity ?? SHIPPED_IDENTITY);
  install(active);
  return active;
}

export const activeWorkforce = (): ActiveWorkforce => active;

/**
 * The tenant words, read when the text is built, never when a module
 * loads (the tenant is chosen after the modules are). Where a text
 * says the client itself it reads `theEmployer`; where it says the
 * party that pays and reports, `payrollBank`.
 */
let loading = false;
const sites: string[] = [];

/** A test sets this while it loads every module: each word read then
 * is recorded with its place, which finds a module that reads one at
 * the top level. Turning it off returns the places found. */
export function forbidWordReads(on: boolean): string[] {
  loading = on;
  return on ? (sites.length = 0, sites) : [...sites];
}

function read(): DemoWords {
  if (loading) {
    const at = (new Error().stack ?? "").split("\n").find((l) =>
      l.includes("/src/") && !l.includes("workforce.ts"));
    sites.push((at ?? "?").trim().replace(/^.*\/src\//, "src/"));
  }
  return active.words;
}
export const theEmployer = (): string => read().theEmployer;
export const TheEmployer = (): string => read().TheEmployer;
export const payrollBank = (): string => read().payrollBank;
export const PayrollBank = (): string => read().ThePayrollBank;
export const salaryFile = (): string => read().salaryFile;
export const SalaryFile = (): string => read().SalaryFile;
export const hqWord = (): string => read().hq;
/** The employer without its article ("bank", "insurer"). */
export const employerNoun = (): string =>
  read().theEmployer.replace(/^the /, "");
/** The same noun with a capital ("Bank", "Insurer"). */
export const EmployerNoun = (): string => {
  const n = employerNoun();
  return n.charAt(0).toUpperCase() + n.slice(1);
};
/** "ZB": the prefix of staff numbers and references. */
export const codePrefix = (): string => active.numberPrefix;
/** "ZDB": the initials of the name, for file and company codes. */
export const codeInitials = (): string => active.initials;
/** "zarqan-demo.test": the name's host, for .test addresses. */
export const emailDomain = (): string => active.emailDomain;

/** The label of a position key ("br-khalidiya"), as the tenant says
 * it: "Khalidiya branch, Abu Dhabi" for the shipped company. */
export function placeLabel(key: string): string {
  const k = `location.${key}`;
  return Object.hasOwn(DEMO_LABELS_EN, k)
    ? (DEMO_LABELS_EN as Record<string, string>)[k] ?? key : key;
}

/** The place without its kind ("Khalidiya", "Al Ain"), for a flat or a
 * desk that sits there. */
export function placeArea(key: string): string {
  return placeShort(key).replace(/\s+(branch|office|yard)$/i, "");
}

/** The tenant's name for a department key ("retail"). */
export function deptLabel(key: string): string {
  const k = `dept.${key}`;
  return Object.hasOwn(DEMO_LABELS_EN, k)
    ? (DEMO_LABELS_EN as Record<string, string>)[k] ?? key : key;
}

/** "a teller", "an office manager": a job in running text. */
export function aJob(key: string): string {
  const l = jobLabel(key).toLowerCase();
  return `${/^[aeiou]/.test(l) ? "an" : "a"} ${l}`;
}

/** A few words of the seed's own trade ("a core banking system"). */
export function term(key: TermKey): string {
  return active.seed.terms?.[key] ?? SHIPPED_TERMS[key];
}
type TermKey = "coreSystem" | "coreUpgrade";
const SHIPPED_TERMS: Readonly<Record<TermKey, string>> = {
  coreSystem: "a core banking system",
  coreUpgrade: "Core banking upgrade" };

/** The tenant's name for a job key ("teller"). */
export function jobLabel(key: string): string {
  const k = `job.${key}`;
  return Object.hasOwn(DEMO_LABELS_EN, k)
    ? (DEMO_LABELS_EN as Record<string, string>)[k] ?? key : key;
}

/** A well-known street or landmark of the shipped company's city; the
 * other workforces use a neutral word, so no tenant shows another's. */
export const landmark = (): string =>
  active.seed.id === "default" ? "Corniche" : "Central";

/** A fictional partner of the company (the insurer of its group cover,
 * its training provider): named after the shipped company for the
 * shipped company, a neutral name for any other. */
export function partnerName(kind: "Insurance" | "Academy"): string {
  const first = active.identity.name.split(/\s+/)[0] ?? "";
  return active.seed.id === "default" ? `${first} Demo ${kind}`
    : `Gulf Demo ${kind}`;
}

/** The short name of a place: the label without the emirate that
 * trails it ("Khalidiya branch"). */
export function placeShort(key: string): string {
  const suffix = `, ${active.identity.emirate}`;
  const l = placeLabel(key);
  return l.endsWith(suffix) ? l.slice(0, -suffix.length) : l;
}
