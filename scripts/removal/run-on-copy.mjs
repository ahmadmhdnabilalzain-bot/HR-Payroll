#!/usr/bin/env node
// Run the removal kit on a TEMPORARY COPY of the repo and check it.
//   node scripts/removal/run-on-copy.mjs <set> [--keep]
// <set> is a group, a comma list, or one of: all-optional, finance-only,
// hr-payroll-only. The master is never touched: the copy is a git
// worktree of HEAD (plus any uncommitted removal files from here).
import {
  copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync,
  readdirSync, statSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const MASTER = resolve(HERE, "..", "..");

export const SETS = {
  "all-optional": ["payroll", "sales", "inventory", "procurement"],
  "finance-only": ["hr", "payroll"],
  "hr-payroll-only": ["finance", "sales", "inventory", "procurement"],
};
export const SINGLE = ["hr", "payroll", "finance", "sales", "inventory",
  "procurement"];

export function expandSet(spec) {
  if (SETS[spec]) return SETS[spec];
  const list = spec.split(",").filter(Boolean);
  if (list.length === 0) throw new Error("no group given");
  return list;
}

/** Files that assert the trial balance balances (when Finance stays). */
export const LEDGER_TESTS = [
  "apps/web/tests/unit/ledger.test.ts",
  "apps/web/tests/unit/ledger-props.test.ts",
  "apps/web/tests/unit/ledger-supplier.test.ts",
  "apps/web/tests/unit/ledger-claims.test.ts",
  "packages/engine/tests/ledger-reports.test.ts",
  "packages/engine/tests/ledger-export.test.ts",
];

const sh = (cmd, cwd) => spawnSync(cmd, { cwd, shell: true,
  stdio: "inherit" }).status === 0;
const out = (cmd, cwd) => spawnSync(cmd, { cwd, shell: true,
  encoding: "utf8" });

function overlayUncommitted(copy) {
  const from = join(MASTER, "scripts", "removal");
  const to = join(copy, "scripts", "removal");
  mkdirSync(to, { recursive: true });
  for (const f of readdirSync(from)) {
    if (f.endsWith(".json")) copyFileSync(join(from, f), join(to, f));
  }
  copyFileSync(join(MASTER, "scripts", "remove-module.mjs"),
    join(copy, "scripts", "remove-module.mjs"));
}

/** Nothing outside the ledger's own folders may still name a ledger. */
function ledgerReferences(copy) {
  const r = out(`grep -rIlE "from \\"[^\\"]*/ledger[/\\"]" ` +
    `apps/web/src apps/web/tests packages --include=*.ts ` +
    `--include=*.tsx --exclude-dir=node_modules`, copy);
  return (r.stdout || "").split("\n").filter(Boolean);
}

export async function runOnCopy(spec, { keep = false } = {}) {
  const want = expandSet(spec);
  const copy = mkdtempSync(join(tmpdir(), "mf-kit-"));
  const rows = [];
  const step = (name, fn) => {
    const t = Date.now();
    console.log(`\n=== ${name}`);
    let ok = false;
    try { ok = fn(); } catch (e) { console.error(String(e)); }
    rows.push([name, ok, (Date.now() - t) / 1000]);
    return ok;
  };
  try {
    if (!step("worktree", () => sh(
      `git worktree add --detach "${copy}" HEAD`, MASTER))) return rows;
    overlayUncommitted(copy);
    const installed = step("install", () =>
      sh("pnpm install --frozen-lockfile --offline", copy) ||
      sh("pnpm install --frozen-lockfile", copy));
    if (!installed) return rows;
    const mod = await import(pathToFileURL(
      join(copy, "scripts", "remove-module.mjs")).href);
    const removed = mod.closure(mod.loadGroups(
      join(copy, "scripts", "removal")), want);
    const financeStays = !removed.includes("finance");
    if (!step(`remove ${removed.join(",")}`, () =>
      sh(`node scripts/remove-module.mjs ${want.join(",")}`, copy))) {
      return rows;
    }
    step("pnpm lines", () => sh("pnpm lines", copy));
    step("typecheck", () => sh("pnpm -r typecheck", copy));
    step("unit tests", () =>
      sh("cd apps/web && npx vitest run tests/unit", copy));
    step("e2e shard verify", () => sh("pnpm e2e:shard verify", copy));
    step("scripts tests", () => sh("node --test scripts/*.test.mjs", copy));
    if (financeStays) {
      step("trial balance (ledger tests)", () => {
        const here = LEDGER_TESTS.filter((f) => existsSync(join(copy, f)));
        if (here.length === 0) return false;
        const web = here.filter((f) => f.startsWith("apps/web/"))
          .map((f) => f.slice("apps/web/".length)).join(" ");
        const eng = here.filter((f) => f.startsWith("packages/engine/"))
          .map((f) => f.slice("packages/engine/".length)).join(" ");
        return (!web || sh(`cd apps/web && npx vitest run ${web}`, copy)) &&
          (!eng || sh(`cd packages/engine && npx vitest run ${eng}`,
            copy));
      });
    } else {
      step("no ledger left behind", () => {
        const left = LEDGER_TESTS.filter((f) => existsSync(join(copy, f)));
        const refs = ledgerReferences(copy);
        for (const f of [...left, ...refs]) console.log(`still: ${f}`);
        return left.length === 0 && refs.length === 0;
      });
    }
    return rows;
  } finally {
    if (keep) console.log(`kept copy: ${copy}`);
    else sh(`git worktree remove --force "${copy}"`, MASTER);
  }
}

export function table(rows) {
  const w = Math.max(5, ...rows.map((r) => r[0].length));
  const lines = [`${"check".padEnd(w)}  result  seconds`];
  for (const [n, ok, s] of rows) {
    lines.push(`${n.padEnd(w)}  ${ok ? "pass  " : "FAIL  "}  ` +
      s.toFixed(1));
  }
  return lines.join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  const spec = a.find((x) => !x.startsWith("--"));
  if (!spec) {
    console.error("usage: run-on-copy.mjs <group|a,b|all-optional|" +
      "finance-only|hr-payroll-only> [--keep]");
    process.exit(2);
  }
  const rows = await runOnCopy(spec, { keep: a.includes("--keep") });
  console.log(`\n${table(rows)}`);
  process.exit(rows.length > 0 && rows.every((r) => r[1]) ? 0 : 1);
}
