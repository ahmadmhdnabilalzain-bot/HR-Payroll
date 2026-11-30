import {
  CHAINS,
  CHAIN_IDS,
  DEFAULT_CHAIN,
  type ChainId,
  type Seat,
  type Signed,
} from "../payrun/flow/chain";
import { isFils } from "../payrun/flow/model";
import type { DemoData } from "../demo/data/types";

/**
 * Hiring requisition, the parts the client sets (LEDGER 24cf, from the
 * owner's 24cc ruling). The request itself, its steps and its budget
 * stay in people/hiring; this adds what a request now carries (the
 * package, the years asked, the nationality asked), the job-description
 * library each client edits, and the client's own chain setting.
 *
 * Money is whole fils in a safe integer (the state is saved as JSON),
 * checked on the way in with `isFils`. Pure: nothing here reads a
 * screen.
 */
/**
 * The pay run's two chains and the one-step preset (HR alone), which
 * is for hiring only, so it is not added to the shared chain list.
 * The API names the same three (`hr-only`, `hr-gm`, `hr-finance-gm`).
 */
export type HireChainId = ChainId | "hr-only";
export const HIRE_DEFAULT_CHAIN: HireChainId = DEFAULT_CHAIN;
/** The seeded story is HR then the General Manager, as before. */
export const HIRE_START_CHAIN: HireChainId = "hr-gm";
export const HIRE_CHAIN_IDS: readonly HireChainId[] = [...CHAIN_IDS,
  "hr-only"];
const HIRE_CHAINS: Readonly<Record<HireChainId, readonly Seat[]>> = {
  ...CHAINS, "hr-only": ["hr"] };
export const isChainId = (x: unknown): x is HireChainId =>
  typeof x === "string" && (HIRE_CHAIN_IDS as readonly string[]).includes(x);

export const ALLOWANCES = ["basic", "housing", "transport", "other"] as
  const;
export type Allowance = (typeof ALLOWANCES)[number];
export type Package = Record<Allowance, number>;

export const NO_PACKAGE: Package = { basic: 0, housing: 0, transport: 0,
  other: 0 };

export const packageTotal = (p: Package): number =>
  ALLOWANCES.reduce((n, k) => n + p[k], 0);

/** "any" is the drop-down's "Does not matter". */
export const NATIONALITY_ANY = "any";
/** Code, English, Arabic. The list is a pick, never typed text. */
export const NATIONALITIES: readonly (readonly [string, string, string])[] =
  [[NATIONALITY_ANY, "Does not matter", "لا يهم"],
    ["AE", "United Arab Emirates", "الإمارات العربية المتحدة"],
    ["GCC", "Any GCC country", "أي دولة خليجية"],
    ["AR", "Any Arab country", "أي دولة عربية"],
    ["IN", "India", "الهند"], ["PK", "Pakistan", "باكستان"],
    ["EG", "Egypt", "مصر"], ["JO", "Jordan", "الأردن"],
    ["LB", "Lebanon", "لبنان"], ["SY", "Syria", "سوريا"],
    ["PH", "Philippines", "الفلبين"], ["BD", "Bangladesh", "بنغلاديش"],
    ["LK", "Sri Lanka", "سريلانكا"], ["NP", "Nepal", "نيبال"],
    ["GB", "United Kingdom", "المملكة المتحدة"]];

export const isNationality = (c: unknown): boolean =>
  NATIONALITIES.some((n) => n[0] === c);

/** What a request carries beyond the budget row (24cc). */
export interface HireExtras {
  /** The library entry it started from ("" when none). */
  templateId: string;
  /** The title when a template other than the role names it. */
  title: string;
  pkg: Package;
  yearsMin: number;
  nationality: string;
  /** Why, in the raiser's words, beside the new or replacement pick. */
  reasonNote: string;
  /** The chain the client had set when it was raised: it keeps it. */
  chain: HireChainId;
}

export const MAX_YEARS = 40;
export const MAX_NOTE = 300;

export type ExtrasWhy = "bad-package" | "need-basic" | "bad-years" |
  "bad-nationality" | "long-note";

export function whyNotExtras(x: HireExtras): ExtrasWhy | null {
  if (!ALLOWANCES.every((k) => isFils(x.pkg[k]))) return "bad-package";
  if (x.pkg.basic <= 0) return "need-basic";
  if (!Number.isInteger(x.yearsMin) || x.yearsMin < 0 ||
    x.yearsMin > MAX_YEARS) return "bad-years";
  if (!isNationality(x.nationality) || !isChainId(x.chain)) {
    return "bad-nationality";
  }
  return x.reasonNote.length > MAX_NOTE ? "long-note" : null;
}

// ---------------------------------------------------------------
// The job-description library
// ---------------------------------------------------------------

/** What HR changed in a template (the text, the lists, the years). */
export interface TemplateEdit {
  description: string;
  mustHave: string[];
  niceToHave: string[];
  yearsMin: number;
}

/** A position the client added to its own library. */
export interface CustomTemplate extends TemplateEdit {
  id: string;
  title: string;
  /** The role whose grade and band it follows. */
  baseJobKey: string;
}

export interface Starter {
  id: string;
  title: string;
  description: string;
  mustHave: string[];
  niceToHave: string[];
  yearsMin: number;
}

/**
 * Starting templates that are not tied to a role on the roster. A
 * client edits them like any other; they hold no client or sector
 * word, and no pay.
 */
export const STARTERS: readonly Starter[] = [
  { id: "starter:driver", title: "Driver",
    description: "Drive the company's vehicles safely and on time.\n\n" +
      "What you will do:\n- Drive staff and deliveries to plan.\n" +
      "- Keep the vehicle clean, fuelled and logged.\n" +
      "- Report any fault or incident the same day.",
    mustHave: ["A valid UAE driving licence",
      "Knows the routes of the emirates served"],
    niceToHave: ["Basic vehicle maintenance", "Arabic and English"],
    yearsMin: 3 }];

export type LibKind = "role" | "starter" | "custom";

export interface LibEntry {
  id: string;
  kind: LibKind;
  title: string;
  /** The role the grade and band come from. */
  jobKey: string;
  description: string;
  mustHave: string[];
  niceToHave: string[];
  yearsMin: number;
  /** HR changed it for this client. */
  edited: boolean;
}

export const DEFAULT_YEARS = 2;
/** Roles a starter follows for its grade, first one on the roster. */
const FOLLOWS = ["archive-clerk", "operations-officer"];

export interface PolSrc { edits: Record<string, TemplateEdit>;
  custom: readonly CustomTemplate[] }

function baseFor(d: DemoData): string {
  const roles = d.hiring.roles();
  return FOLLOWS.find((k) => roles.some((r) => r.jobKey === k))
    ?? roles[0]?.jobKey ?? "";
}

/**
 * Every template the client can start a request from: the roles on its
 * roster (the data's own text), the starters and what it added, each
 * with the client's edits laid over it.
 */
export function libraryOf(d: DemoData, pol: PolSrc): LibEntry[] {
  const dept = d.hiring.departments()[0]?.id ?? "";
  const lay = (id: string, e: LibEntry): LibEntry => {
    const x = pol.edits[id];
    return x === undefined ? e : { ...e, ...x, edited: true };
  };
  const roles = d.hiring.roles().map((r): LibEntry => {
    const c = d.hiring.criteria(r.jobKey);
    const id = `role:${r.jobKey}`;
    return lay(id, { id, kind: "role", title: r.title, jobKey: r.jobKey,
      description: d.hiring.jobDescription(r.jobKey,
        r.departmentIds[0] ?? dept), mustHave: c.mustHave,
      niceToHave: c.niceToHave, yearsMin: DEFAULT_YEARS, edited: false });
  });
  const base = baseFor(d);
  const starters = STARTERS.map((s): LibEntry => lay(s.id, { id: s.id,
    kind: "starter", title: s.title, jobKey: base,
    description: s.description, mustHave: [...s.mustHave],
    niceToHave: [...s.niceToHave], yearsMin: s.yearsMin,
    edited: false }));
  const custom = pol.custom.map((c): LibEntry => ({ id: c.id,
    kind: "custom", title: c.title, jobKey: c.baseJobKey,
    description: c.description, mustHave: c.mustHave,
    niceToHave: c.niceToHave, yearsMin: c.yearsMin, edited: false }));
  return [...roles, ...starters, ...custom];
}

/** The entry for a role's job key, when the roster has it. */
export const entryOfRole = (lib: readonly LibEntry[], jobKey: string):
  LibEntry | undefined => lib.find((e) => e.id === `role:${jobKey}`);

export type TemplateWhy = "need-title" | "need-text" | "need-role" |
  "bad-years" | "unknown";

export function whyNotTemplate(t: TemplateEdit & { title?: string;
  baseJobKey?: string }, roles: readonly { jobKey: string }[]):
  TemplateWhy | null {
  if (t.title !== undefined && t.title.trim().length < 2) {
    return "need-title";
  }
  if (t.description.trim().length < 10) return "need-text";
  if (t.baseJobKey !== undefined &&
    !roles.some((r) => r.jobKey === t.baseJobKey)) return "need-role";
  return Number.isInteger(t.yearsMin) && t.yearsMin >= 0 &&
    t.yearsMin <= MAX_YEARS ? null : "bad-years";
}

// ---------------------------------------------------------------
// The client's settings
// ---------------------------------------------------------------

export interface PolLog extends Signed {
  seq: number;
  what: "chain" | "nationality" | "template" | "template-reset" |
    "template-added" | "template-removed";
}

/** Finance's check, tied to the request as it stood: any step or edit
 * after it (`rev` moves) puts the check aside, so it never covers a
 * request that has changed since. */
export interface HireCheck extends Signed { rev: number }

export const checkOf = (checks: Readonly<Record<string, HireCheck>>,
  id: string, rev: number): HireCheck | undefined => {
  const c = checks[id];
  return c !== undefined && c.rev === rev ? c : undefined;
};

export interface HirePol {
  chain: HireChainId;
  /** The post draft names the nationality asked (off unless set). */
  showNationality: boolean;
  edits: Record<string, TemplateEdit>;
  custom: CustomTemplate[];
  /** Finance's check of a request, by request id. */
  checks: Record<string, HireCheck>;
  log: PolLog[];
  seq: number;
}

export interface HirePolSlice { hirePol: HirePol }

export const HIREPOL_INITIAL: HirePolSlice = { hirePol: {
  chain: HIRE_START_CHAIN, showNationality: false, edits: {}, custom: [],
  checks: {}, log: [], seq: 1 } };

/** The seats a request passes, in order (HR, [Finance], [GM]). */
export const seatsOf = (chain: HireChainId) => HIRE_CHAINS[chain];
export const needsFinance = (chain: HireChainId): boolean =>
  HIRE_CHAINS[chain].includes("finance");

/** The chain a request follows: the one it was raised under. */
export const chainOfExtras = (x: HireExtras | null): HireChainId =>
  x === null ? HIRE_START_CHAIN : x.chain;

/** The words of what a request needs next, for every screen. */
export type Waits = "hr" | "finance" | "gm" | null;

/** Who a request waits for, from its status and the chain. */
export function waitsFor(status: string, chain: HireChainId,
  checked: boolean): Waits {
  if (status === "with-hr" || status === "changes") return "hr";
  if (status !== "with-gm") return null;
  return needsFinance(chain) && !checked ? "finance" : "gm";
}

// ---------------------------------------------------------------
// The post draft's extra lines
// ---------------------------------------------------------------

/**
 * The lines a signed-off request adds to the post draft: the years
 * asked and, only when the client set it, the nationality asked. The
 * package is never part of a post (HR holds the pay).
 */
export function postLines(x: HireExtras | null, showNationality: boolean,
  say: { years(n: number): string; nationality(name: string): string }):
  string[] {
  if (x === null) return [];
  const out: string[] = [];
  if (x.yearsMin > 0) out.push(say.years(x.yearsMin));
  const nat = NATIONALITIES.find((n) => n[0] === x.nationality);
  if (showNationality && nat !== undefined && nat[0] !== NATIONALITY_ANY) {
    out.push(say.nationality(nat[1]));
  }
  return out;
}

/** The post's own English: a job post is written in the company's. */
export const POST_WORDS = {
  years: (n: number): string => `At least ${n} ${n === 1 ? "year"
    : "years"} of experience`,
  nationality: (name: string): string => `Nationality: ${name}`,
};
