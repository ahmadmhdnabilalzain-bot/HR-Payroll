/**
 * A cheap source gate beside the CodeQL job: shipped code (package
 * and app src/ trees, deploy/ outside tests) must not use eval(),
 * new Function(), or import child_process, unless the file is on the
 * ALLOW list below with a reason. Comment-only lines are ignored.
 * It is a grep, not an analysis: it misses indirect calls.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const RULES = [
  { id: "eval", re: /(^|[^\w.])eval\s*\(/ },
  { id: "new-function", re: /\bnew\s+Function\s*\(/ },
  { id: "child_process", re: /\bchild_process\b/ },
];

/** file (repo-relative) -> rule ids it may use, with the reason. */
export const ALLOW = {};

const SKIP = new Set(["node_modules", "dist", "dist-offline"]);
const CODE = /\.(ts|tsx|mjs|js)$/;
const TEST = /\.(test|spec)\.|\/tests?\//;

export function scanText(text) {
  const hits = [];
  text.split("\n").forEach((line, i) => {
    const t = line.trim();
    if (/^(\/\/|\/\*|\*)/.test(t)) return;
    for (const r of RULES) {
      if (r.re.test(line)) hits.push({ line: i + 1, rule: r.id });
    }
  });
  return hits;
}

function walk(dir, out) {
  if (!existsSync(dir)) return;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (!SKIP.has(e.name)) walk(p, out);
    } else if (CODE.test(e.name) && !TEST.test(p)) out.push(p);
  }
}

export function shippedFiles(root) {
  const out = [];
  for (const top of ["packages", "apps"]) {
    if (!existsSync(join(root, top))) continue;
    for (const d of readdirSync(join(root, top))) {
      walk(join(root, top, d, "src"), out);
    }
  }
  walk(join(root, "deploy"), out);
  return out.map((p) => p.slice(root.length + 1));
}

export function findViolations(root, allow = ALLOW) {
  const bad = [];
  for (const f of shippedFiles(root)) {
    const ok = allow[f]?.rules ?? [];
    for (const h of scanText(readFileSync(join(root, f), "utf8"))) {
      if (!ok.includes(h.rule)) bad.push({ file: f, ...h });
    }
  }
  return bad;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = join(fileURLToPath(import.meta.url), "..", "..");
  const bad = findViolations(root);
  for (const b of bad) console.error(`${b.file}:${b.line} ${b.rule}`);
  if (bad.length) process.exit(1);
  console.log(`code gate: ${shippedFiles(root).length} files clean`);
}
