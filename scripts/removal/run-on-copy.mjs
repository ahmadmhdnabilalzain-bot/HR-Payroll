#!/usr/bin/env node
// Run the removal kit on a TEMPORARY COPY of the repo and check it.
//   node scripts/removal/run-on-copy.mjs <set> [--keep]
// <set> is a group, a comma list, or one of: all-optional, finance-only,
// hr-payroll-only. The master is never touched: the copy is a git
// worktree of HEAD plus the master's uncommitted changes.
import {
  copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync,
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

/** The copy is HEAD plus everything the master has changed and not yet
 * committed (so a master refactor and a group file are judged together,
 * as they will be once committed). Removed files are removed. */
function overlayUncommitted(copy) {
  const names = (cmd) => (out(cmd, MASTER).stdout || "").split("\n")
    .filter(Boolean);
  const changed = [...names("git diff --no-renames --name-only HEAD"),
    ...names("git ls-files --others --exclude-standard")];
  for (const f of new Set(changed)) {
    const from = join(MASTER, f);
    const to = join(copy, f);
    if (!existsSync(from)) { rmSync(to, { force: true }); continue; }
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(from, to);
  }
}

/** The one ledger file a Finance-less copy keeps: HR's expense policy
 * reads its label-to-category table (`categoryOfLabel`), and the group
 * strips its ledger-facing half. Nothing else of the ledger may stay. */
const LEDGER_KEEP = new Set(["apps/web/src/ledger/claims.ts"]);

/** Ledger files still in the copy, and files that import one of them
 * (a real import line only: a quoted import in a test fixture string,
 * a sibling `./ledger` file and the engine's own money rules are not it). */
function ledgerLeft(copy) {
  const left = [];
  for (const d of ["apps/web/src/ledger", "packages/api/src/ledger"]) {
    const r = out(`find ${d} -type f`, copy);
    for (const f of (r.stdout || "").split("\n").filter(Boolean)) {
      if (!LEDGER_KEEP.has(f)) left.push(f);
    }
  }
  const r = out(`grep -rIlP "^(import|export|\\}) [^'\\"]*from ` +
    `\\"(\\.\\./)+ledger/(?!claims\\")" apps/web/src apps/web/tests ` +
    `packages/api --include=*.ts --include=*.tsx ` +
    `--exclude-dir=node_modules`, copy);
  return [...left, ...(r.stdout || "").split("\n").filter(Boolean)];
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
    // The leak-route lists name every module's routes; a copy that lost
    // modules rewrites them first, so the test below judges the copy.
    step("leak-routes regenerate", () => sh(
      "cd apps/web && LEAK_ROUTES_WRITE=1 npx vitest run " +
      "tests/unit/leak-routes.test.ts", copy));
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
        const rest = ledgerLeft(copy);
        for (const f of [...left, ...rest]) console.log(`still: ${f}`);
        return left.length === 0 && rest.length === 0;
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
