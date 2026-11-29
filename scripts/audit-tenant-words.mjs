/**
 * Audit of hard-coded client strings (tenant-configuration spec, 5 and
 * migration step 0). Counts, per package source folder, how often the
 * words that belong to one client (the demo bank) or to one payroll
 * route (WPS, SIF) appear in code. The ratchet test compares the counts
 * with `scripts/tenant-words.baseline.json` and fails when one rises.
 *
 *   node scripts/audit-tenant-words.mjs            print the table
 *   node scripts/audit-tenant-words.mjs --update   rewrite the baseline
 *
 * Counts are raw occurrences of a pattern (like `grep -o | wc -l`).
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Package name and its source folder (W, D, E, K, C, A in the spec). */
export const PACKAGES = {
  web: "apps/web/src",
  "demo-data": "packages/demo-data/src",
  engine: "packages/engine/src",
  wps: "packages/wps/src",
  contract: "packages/contract/src",
  api: "packages/api/src",
  tenant: "packages/tenant/src",
};

/** The patterns of the spec (5.1), one row per search. */
export const PATTERNS = {
  zarqan: /Zarqan|زرقان/g,
  demoBank: /Demo Bank/g,
  theBank: /\bthe bank\b/gi,
  bankPossessive: /\bbank's\b/gi,
  bank: /\bbank(s|'s)?\b/gi,
  wps: /\bWPS\b/g,
  sif: /\bSIF\b/g,
  salaryFile: /salary file/gi,
  mohre: /MOHRE/g,
  headOffice: /Head office/g,
  places: /Khalidiya|Al Ain|Corniche|Abu Dhabi/g,
  bankingVocab: new RegExp("\\b(Teller|AML|Credit and risk|" +
    "Corporate banking|Retail and branches|Branch manager|" +
    "Relationship (manager|officer)|Payments officer|Credit analyst|" +
    "Head of corporate)\\b", "g"),
};

const EXT = new Set([".ts", ".tsx"]);
const SKIP = new Set(["node_modules", "dist", "dist-offline"]);

export function sourceFiles(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (!SKIP.has(e.name)) out.push(...sourceFiles(p));
    } else if (EXT.has(extname(e.name))) out.push(p);
  }
  return out.sort();
}

export function countText(text) {
  const row = {};
  for (const [name, re] of Object.entries(PATTERNS)) {
    row[name] = (text.match(re) ?? []).length;
  }
  return row;
}

/** `{ package: { pattern: count } }` for the tree at `root`. */
export function audit(root = ROOT) {
  const out = {};
  for (const [pkg, dir] of Object.entries(PACKAGES)) {
    const row = Object.fromEntries(Object.keys(PATTERNS).map((k) => [k, 0]));
    for (const f of sourceFiles(join(root, dir))) {
      const c = countText(readFileSync(f, "utf8"));
      for (const k of Object.keys(row)) row[k] += c[k];
    }
    out[pkg] = row;
  }
  return out;
}

/** `{ "web.zarqan": 3 }`: one key per package and pattern. */
export function flatten(counts) {
  const out = {};
  for (const [pkg, row] of Object.entries(counts)) {
    for (const [k, n] of Object.entries(row)) out[`${pkg}.${k}`] = n;
  }
  return out;
}

/** Every key where `now` is above `base` (a missing base key is 0). */
export function rises(now, base) {
  const out = [];
  for (const [key, n] of Object.entries(flatten(now))) {
    const was = base[key] ?? 0;
    if (n > was) out.push({ key, was, now: n });
  }
  return out;
}

/** One line per key, so parallel merges touch only their own lines. */
export function format(counts) {
  const lines = Object.entries(flatten(counts)).map(([k, n]) =>
    ` ${JSON.stringify(k)}: ${n}`);
  return `{\n${lines.join(",\n")}\n}\n`;
}

export const BASELINE = join(ROOT, "scripts", "tenant-words.baseline.json");

function table(counts) {
  const keys = Object.keys(PATTERNS);
  const head = ["package", ...keys].join("\t");
  const rows = Object.entries(counts).map(([pkg, r]) =>
    [pkg, ...keys.map((k) => r[k])].join("\t"));
  return [head, ...rows].join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const counts = audit();
  if (process.argv.includes("--update")) {
    writeFileSync(BASELINE, format(counts));
    console.log("baseline written");
  } else console.log(table(counts));
}
