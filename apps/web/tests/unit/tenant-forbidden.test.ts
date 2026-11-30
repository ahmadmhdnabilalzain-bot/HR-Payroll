import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { flatten } from "../../src/i18n/t";
import { en } from "../../src/i18n/en";
import { ar } from "../../src/i18n/ar";
import { setTenantConfig, wordVars } from "../../src/tenant/tenant";

/**
 * T2 (catalogue scan) and T3 (data scan) of the tenant spec, section
 * 8.2. For each tenant, every English and Arabic catalogue string is
 * filled with that tenant's words (so a split string is caught) and
 * every string in the demo data is read; each is tested against the
 * tenant's forbidden list (8.1, as revised in 11 and 11.1: the WPS
 * words are not forbidden for the insurer while its route is
 * unconfirmed, and there is no hospitality tenant yet).
 *
 * The catalogues and the demo data still hold the demo bank's own
 * words (their owners are migrating them), so this is a ratchet, not a
 * green wall: `tenant-forbidden.baseline.json` lists the offenders
 * that exist today. A NEW offender fails the test. A listed one that
 * has been cleaned is reported (`stale`) and the baseline is rewritten
 * with `TENANT_FORBIDDEN_WRITE=1`; it never fails, so a cleaner is not
 * blocked.
 */
const BASELINE = join(__dirname, "tenant-forbidden.baseline.json");

const PEOPLE = "Zarqan|زرقان|El Nilein|النيلين|Najma|نجمة|Mirsal|مرسال";
/** What belongs to the demo bank alone (name, number prefixes, its
 * mail host and its districts): no other tenant shows any of it. */
const ZARQAN_ONLY = "\\bZD?B-|\\bZDB\\d|zarqan-demo|Khalidiya|Al Ain|" +
  "Corniche";
const OTHER_NAMES: Record<string, string> = {
  zarqan: "Najma|نجمة|Mirsal|مرسال|El Nilein|النيلين",
  najma: "Zarqan|زرقان|Mirsal|مرسال|El Nilein|النيلين",
  mirsal: "Zarqan|زرقان|Najma|نجمة|El Nilein|النيلين",
  elnilein: "Zarqan|زرقان|Najma|نجمة|Mirsal|مرسال",
};
/** The employee's own bank words are generic (spec 8.1): "the bank
 * letter", "the bank details" are not the client or the payroll bank. */
const GENERIC = "(?! (?:letter|details|account|statement|reference|table)" +
  "\\b)";
/** What a tenant that is not a bank must not show (spec 8.1). */
const BANK_ONLY = `\\bthe bank('s)?\\b${GENERIC}|\\bTeller\\b|` +
  "Corporate banking|Retail and branches|Branch manager|Core banking";

const TENANTS = ["zarqan", "najma", "mirsal", "elnilein"] as const;

/** The forbidden list of one tenant. */
function forbiddenFor(id: string, c: TenantConfig): RegExp {
  const parts = [OTHER_NAMES[id] ?? PEOPLE];
  if (id !== "zarqan") parts.push(ZARQAN_ONLY);
  if (c.sector.profile !== "bank") parts.push(BANK_ONLY);
  return new RegExp(parts.join("|"), "i");
}

const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};

function fill(text: string, vars: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (all, n: string) => vars[n] ?? all);
}

/** Offenders of the catalogues for the tenant now set. */
function catalogueOffenders(id: string, c: TenantConfig): string[] {
  const out: string[] = [];
  const re = forbiddenFor(id, c);
  for (const [lang, cat] of [["en", en], ["ar", ar]] as const) {
    for (const [key, v] of Object.entries(flatten(cat))) {
      const text = typeof v === "string" ? v : Object.values(v).join(" ");
      if (re.test(fill(text, wordVars(lang)))) out.push(`${lang}:${key}`);
    }
  }
  return out;
}

/**
 * Every string in a value, with its path (indices dropped, so the
 * offenders group by field and the list stays short). With `call`, a
 * function that takes no argument is called and what it returns is
 * walked too (the adapter keeps most of its text behind such
 * accessors); its path ends in "()".
 */
function strings(v: unknown, path = "", call = false,
  seen = new Set<unknown>(), budget = { n: 3_000_000 }):
  { path: string; text: string }[] {
  if (budget.n-- <= 0) return [];
  if (typeof v === "string") return [{ path, text: v }];
  if (typeof v === "function") {
    if (!call || v.length !== 0 || seen.has(v)) return [];
    seen.add(v);
    let r: unknown;
    try { r = (v as () => unknown)(); } catch { return []; }
    return strings(r, `${path}()`, call, seen, budget);
  }
  if (v === null || typeof v !== "object" || seen.has(v)) return [];
  seen.add(v);
  if (Array.isArray(v)) {
    return v.flatMap((x) => strings(x, path, call, seen, budget));
  }
  if (v instanceof Map) {
    return [...v.values()].flatMap((x) =>
      strings(x, path, call, seen, budget));
  }
  return Object.entries(v).flatMap(([k, x]) =>
    strings(x, path === "" ? k : `${path}.${k}`, call, seen, budget));
}

/** A field that is a key (a position in the organisation: "teller",
 * "br-khalidiya", spec 11.2), looked up in a label table to be shown,
 * never shown itself. The words on it are the client's (labels). */
const KEY_FIELD = new RegExp("(?:^|\\.)(?:id|siteId|jobKey|location|" +
  "role|canCover|skillId)(?:\\(\\))?$");

function dataOffenders(id: string, c: TenantConfig, deep: boolean):
  string[] {
  const re = forbiddenFor(id, c);
  const hit = new Set<string>();
  for (const s of strings(buildDemoData(), "", deep)) {
    if (deep !== s.path.includes("(")) continue;
    if (KEY_FIELD.test(s.path)) continue;
    if (re.test(s.text)) hit.add(s.path);
  }
  return [...hit].sort();
}

interface Baseline {
  catalogue: Record<string, string[]>;
  data: Record<string, string[]>;
  /** Text reached through the adapter's accessors (measured after the
   * first two were; same rule: it only shrinks). */
  deep: Record<string, string[]>;
}
const read = (): Baseline => existsSync(BASELINE)
  ? JSON.parse(readFileSync(BASELINE, "utf8")) as Baseline
  : { catalogue: {}, data: {}, deep: {} };

const WRITE = process.env["TENANT_FORBIDDEN_WRITE"] === "1";
const now: Baseline = { catalogue: {}, data: {}, deep: {} };

afterEach(() => setTenantConfig(null));

for (const id of TENANTS) {
  describe(`${id}: forbidden words (T2 catalogues, T3 data)`, () => {
    for (const kind of ["catalogue", "data", "deep"] as const) {
      it(`${kind}: no offender beyond the baseline`, () => {
        const c = config(id);
        setTenantConfig(c);
        const found = kind === "catalogue" ? catalogueOffenders(id, c)
          : dataOffenders(id, c, kind === "deep");
        now[kind][id] = found;
        if (WRITE) return;
        const listed = new Set(read()[kind][id] ?? []);
        expect(found.filter((x) => !listed.has(x)),
          `new offenders for ${id}`).toEqual([]);
      });
    }
  });
}

describe("the detectors", () => {
  it("a planted word is found, in a catalogue string and in data", () => {
    const najma = config("najma");
    const re = forbiddenFor("najma", najma);
    expect(re.test("The bank checks it")).toBe(true);
    expect(re.test("Zarqan Demo Bank")).toBe(true);
    expect(re.test("Teller")).toBe(true);
    expect(re.test("bank details and the payroll bank")).toBe(false);
    // A split string is caught once the words are filled in.
    expect(re.test(fill("{TheEmployer} checks it",
      { TheEmployer: "The bank" }))).toBe(true);
    expect(re.test(fill("{TheEmployer} checks it",
      { TheEmployer: najma.words.TheEmployer }))).toBe(false);
    const found = strings({ people: [{ job: { title: "Teller" } }],
      note: "ok" });
    expect(found).toEqual([{ path: "people.job.title", text: "Teller" },
      { path: "note", text: "ok" }]);
  });

  it("the bank is not forbidden its own words; others are", () => {
    expect(forbiddenFor("zarqan", config("zarqan")).test("the bank"))
      .toBe(false);
    expect(forbiddenFor("zarqan", config("zarqan")).test("Najma"))
      .toBe(true);
    expect(forbiddenFor("elnilein", config("elnilein")).test("Zarqan"))
      .toBe(true);
    expect(forbiddenFor("mirsal", config("mirsal")).test("the bank's"))
      .toBe(true);
  });

  it("the insurer's salary-file words are not forbidden (11.1)", () => {
    const re = forbiddenFor("najma", config("najma"));
    expect(re.test("the WPS file, not confirmed")).toBe(false);
  });
});

describe("the baseline", () => {
  it.runIf(WRITE)("is rewritten on request (TENANT_FORBIDDEN_WRITE=1)",
    () => {
      writeFileSync(BASELINE, JSON.stringify(now, null, 1) + "\n");
    });

  it("the reference bank has no offender in its catalogue or data", () => {
    const b = read();
    expect(b.catalogue["zarqan"] ?? []).toEqual([]);
    expect(b.data["zarqan"] ?? []).toEqual([]);
    expect(b.deep["zarqan"] ?? []).toEqual([]);
  });

  it("the baseline holds no entry that is already cleaned", () => {
    // A cleaned entry must be deleted from the baseline (rewrite it
    // with TENANT_FORBIDDEN_WRITE=1), so the list can only shrink.
    const stale: string[] = [];
    for (const kind of ["catalogue", "data", "deep"] as const) {
      for (const id of TENANTS) {
        for (const x of read()[kind][id] ?? []) {
          if (!(now[kind][id] ?? []).includes(x)) {
            stale.push(`${kind} ${id}: ${x}`);
          }
        }
      }
    }
    if (WRITE) return;
    expect(stale).toEqual([]);
  });

  it("the write switch is never left on in CI", () => {
    expect(WRITE && process.env.CI !== undefined).toBe(false);
  });
});
