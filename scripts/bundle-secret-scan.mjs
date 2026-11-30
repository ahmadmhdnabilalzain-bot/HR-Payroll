import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Scans a built bundle for secret-looking strings. Usage:
 * node scripts/bundle-secret-scan.mjs [dir] (default apps/web/dist).
 * It is a tripwire, not proof: it catches common shapes only.
 */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PEM = "-----BEGIN [A-Z ]*PRIVATE KEY-----";
const NAME = "[\\w.-]*(?:secret|private|token|password)[\\w.-]*";

export const RULES = [
  { id: "pem-private-key", re: new RegExp(PEM) },
  { id: "aws-access-key-id", re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { id: "sk-token", re: /\bsk-[A-Za-z0-9_-]{20,}/ },
  { id: "github-token", re: /\bgh[pousr]_[A-Za-z0-9]{30,}/ },
  { id: "jwt", re: /\beyJ[\w-]{8,}\.eyJ[\w-]{8,}\.[\w-]{8,}/ },
  { id: "assigned-secret", re: new RegExp(
    `(?:^|[^\\w])${NAME}["']?\\s*[:=]\\s*["'](?:[0-9a-fA-F]{32,}|` +
    `[A-Za-z0-9+/_-]{40,}={0,2})["']`, "i") },
];

/** Exact matched strings known to be safe (fixtures, public hashes). */
export const ALLOW = new Set([]);

const EXT = /\.(?:js|mjs|css|html|json|map|txt|svg)$/;

function* files(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* files(p);
    else if (EXT.test(e.name)) yield p;
  }
}

/** Scan one text; returns [{ rule, sample }] without the full value. */
export function scanText(text, allow = ALLOW) {
  const hits = [];
  for (const { id, re } of RULES) {
    const g = new RegExp(re.source, re.flags.replace("g", "") + "g");
    for (const m of text.matchAll(g)) {
      if (allow.has(m[0])) continue;
      hits.push({ rule: id, sample: m[0].slice(0, 12) + "..." });
    }
  }
  return hits;
}

export function scanDir(dir, allow = ALLOW) {
  const out = [];
  for (const f of files(dir)) {
    if (statSync(f).size > 20_000_000) continue;
    for (const h of scanText(readFileSync(f, "utf8"), allow)) {
      out.push({ file: relative(dir, f), ...h });
    }
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] ?? join(ROOT, "apps/web/dist");
  let hits;
  try { hits = scanDir(dir); } catch (e) {
    console.error(`bundle-secret-scan: cannot read ${dir}: ${e.message}`);
    process.exit(2);
  }
  for (const h of hits) console.error(`${h.file}: ${h.rule} (${h.sample})`);
  if (hits.length > 0) process.exit(1);
  console.log(`bundle-secret-scan: clean (${dir})`);
}
