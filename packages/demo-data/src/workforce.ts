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
export const WORKFORCE_IDS = ["default", "insurer", "construction"] as
  const;
export type WorkforceId = (typeof WORKFORCE_IDS)[number];

/** Who the company is: from the tenant's identity. */
export interface WorkforceIdentity {
  name: string;
  nameAr: string;
  emirate: string;
  /** The tenant's word for its head office (`words.hq`). */
  hq?: string;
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

const SEEDS: ReadonlyMap<WorkforceId, WorkforceSeed> = new Map([
  ["default", SHIPPED], ["insurer", INSURER],
  ["construction", CONSTRUCTION],
]);
const SHIPPED_IDENTITY: WorkforceIdentity = { name: DEMO_BANK.name,
  nameAr: DEMO_BANK.nameAr, emirate: DEMO_BANK.emirate };

function describeOf(seed: WorkforceSeed, identity: WorkforceIdentity)
  : ActiveWorkforce {
  return { seed, identity, emailDomain: emailDomainOf(identity.name),
    numberPrefix: numberPrefixOf(identity.name) };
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
