#!/usr/bin/env node
// The removal kit: delete product groups from a COPY of the repo.
//   node scripts/remove-module.mjs <group>[,<group>...] [--dry-run]
//        [--root <dir>] [--check]
// Run it on the client's duplicate, never on the master. Groups are
// data: scripts/removal/<group>.json (see docs/ops/new-client-fork.md).
import {
  existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const val = (n) => {
  const i = args.indexOf(n);
  return i < 0 ? null : args[i + 1];
};
const root = resolve(val("--root") ?? join(HERE, ".."));
const dry = flag("--dry-run");
const asked = (args.find((a) => !a.startsWith("--") &&
  a !== val("--root")) ?? "").split(",").filter(Boolean);

export function loadGroups(dir = join(HERE, "removal")) {
  const out = {};
  for (const f of readdirSync(dir)) {
    if (f.endsWith(".json")) {
      const g = JSON.parse(readFileSync(join(dir, f), "utf8"));
      out[g.group] = g;
    }
  }
  return out;
}

/** The groups to remove: those asked for plus every group that needs
 * one of them (removing Finance removes Sales and Procurement). */
export function closure(groups, want) {
  const out = new Set(want);
  for (let grew = true; grew;) {
    grew = false;
    for (const g of Object.values(groups)) {
      if (!out.has(g.group) && (g.needs ?? []).some((n) => out.has(n))) {
        out.add(g.group);
        grew = true;
      }
    }
  }
  return [...out];
}

const log = (m) => console.log(m);

function walk(dir, acc = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".git", "dist"].includes(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, acc);
    else acc.push(p);
  }
  return acc;
}

// Real import lines only (a quoted import inside a string is ignored).
const REL = new RegExp('^\\s*(?:import|export)\\b[^;"\']*?from\\s+' +
  '"(\\.{1,2}/[^"]*)"|^\\s*import\\s+"(\\.{1,2}/[^"]*)"', "gm");
const EXTS = ["", ".ts", ".tsx", ".js", ".mjs", ".json", ".css",
  "/index.ts", "/index.tsx"];
const resolves = (from, spec) => EXTS.some((x) =>
  existsSync(resolve(dirname(from), spec + x)) &&
  (x !== "" || statSync(resolve(dirname(from), spec)).isFile()));

/** Tests and specs whose relative imports no longer resolve go too. */
function pruneBroken(base, plan) {
  const spots = ["apps/web/tests", "apps/web/e2e", "packages"]
    .map((d) => join(base, d)).filter(existsSync);
  const gone = [];
  for (const s of spots) {
    for (const f of walk(s)) {
      if (!/\.(test|spec)\.tsx?$/.test(f) && !/tests?\/.*\.ts$/.test(f)) {
        continue;
      }
      if (!f.endsWith(".ts") && !f.endsWith(".tsx")) continue;
      const src = readFileSync(f, "utf8");
      for (const m of src.matchAll(REL)) {
        if (!resolves(f, m[1] ?? m[2])) { gone.push(f); break; }
      }
    }
  }
  for (const f of gone) {
    log(`prune ${relative(base, f)} (imports something removed)`);
    if (!plan) rmSync(f, { force: true });
  }
  return gone.length;
}

/** A `delete` path may end in `*` (a prefix glob on the last segment):
 * "apps/web/e2e/crm*" matches every sibling whose name starts "crm".
 * No match means nothing to delete, like a missing path. */
export function expand(base, p) {
  if (!p.endsWith("*")) return [p];
  const cut = p.lastIndexOf("/") + 1;
  const dir = join(base, p.slice(0, cut));
  if (!existsSync(dir)) return [];
  const pre = p.slice(cut, -1);
  return readdirSync(dir).filter((n) => n.startsWith(pre))
    .map((n) => p.slice(0, cut) + n);
}

export function apply(base, names, groups, dryRun) {
  const list = closure(groups, names);
  for (const n of list) if (!groups[n]) throw new Error(`no group ${n}`);
  log(`removing: ${list.join(", ")}${dryRun ? " (dry run)" : ""}`);
  // One group alone must match everything. Several groups may cut the
  // same line: the second finds it gone, which is not an error.
  // A miss on a file that an earlier entry of this run already changed
  // is that overlap; anything else (a renamed or drifted file) throws.
  const touched = new Set();
  let drift = 0;
  const miss = (m, file) => {
    if (touched.has(file)) {
      log(`note   ${m} (an earlier group changed this file)`);
    } else if (list.length === 1 || flag("--strict")) {
      throw new Error(m);
    } else {
      drift += 1;
      log(`DRIFT  ${m} (the file may have moved: check the group file)`);
    }
  };
  for (const n of list) {
    const g = groups[n];
    for (const p of (g.delete ?? []).flatMap((d) => expand(base, d))) {
      const at = join(base, p);
      if (!existsSync(at)) { log(`skip   ${p} (not there)`); continue; }
      log(`delete ${p}`);
      if (!dryRun) rmSync(at, { recursive: true, force: true });
    }
    for (const e of g.strip ?? []) {
      const at = join(base, e.file);
      if (!existsSync(at)) { log(`skip   ${e.file} (not there)`); continue; }
      const re = new RegExp(e.pattern, "gm");
      const text = readFileSync(at, "utf8");
      const next = text.replace(re, "");
      log(`strip  ${e.file} /${e.pattern}/ (${text === next ? 0 : "yes"})`);
      if (text === next && !e.optional) {
        miss(`strip matched nothing: ${e.file} ${e.pattern}`, e.file);
      }
      if (text !== next) touched.add(e.file);
      if (!dryRun) writeFileSync(at, next);
    }
    for (const e of g.edits ?? []) {
      const at = join(base, e.file);
      if (!existsSync(at)) { log(`skip   ${e.file} (not there)`); continue; }
      const text = readFileSync(at, "utf8");
      const next = e.regex ? text.replace(new RegExp(e.find, "gm"),
        e.replace ?? "") : text.split(e.find).join(e.replace ?? "");
      log(`edit   ${e.file}`);
      if (text === next && !e.optional) {
        miss(`edit matched nothing: ${e.file} ${e.find}`, e.file);
      }
      if (text !== next) touched.add(e.file);
      if (!dryRun) writeFileSync(at, next);
    }
  }
  if (drift > 0) log(`${drift} entr${drift === 1 ? "y" : "ies"} matched ` +
    "nothing and no earlier group explains it: re-run with --strict " +
    "and fix the group files");
  const pruned = pruneBroken(base, dryRun);
  log(`pruned ${pruned} test file(s)`);
  return list;
}

function run(cmd, cwd) {
  log(`$ ${cmd}`);
  const r = spawnSync(cmd, { cwd, shell: true, stdio: "inherit" });
  return r.status === 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (asked.length === 0) {
    console.error("usage: remove-module.mjs <group>[,<group>] " +
      "[--dry-run] [--root dir] [--check]\ngroups: " +
      Object.keys(loadGroups()).join(", "));
    process.exit(2);
  }
  apply(root, asked, loadGroups(), dry);
  if (flag("--check") && !dry) {
    const ok = run("pnpm lines", root) &&
      run("pnpm -r typecheck", root) &&
      run("cd apps/web && npx vitest run tests/unit", root);
    process.exit(ok ? 0 : 1);
  }
}
