#!/usr/bin/env node
/**
 * i18n-area-plan: decides, by static text analysis, which English
 * catalogue namespaces (apps/web/src/i18n/en/<ns>.ts) could load on
 * demand with one feature area, and which must stay in the core
 * bundle. Run from the repo root:
 *
 *   node apps/web/scripts/i18n-area-plan.mjs [--json]
 *
 * Prints one JSON object to stdout. The --json flag is accepted and
 * changes nothing: the output is always JSON.
 *
 * Rules, checked in this order; the first that holds decides:
 *   loader ref    referenced from src/i18n/* (not en/ or ar/)
 *   shared ref    referenced from a SHARED folder or a root src file
 *   outside src   referenced from a file outside apps/web/src
 *   direct import a runtime import of en/<ns> from any file
 *   dynamic key   a key built from the namespace name (see limits)
 *   core-static   referenced from a file in the static import closure
 *                 of src/main.tsx (static, runtime imports only)
 *   two areas     referenced from two or more area folders
 *   unreferenced  no code reference at all (kept in core, safe)
 *   area          every code reference lives in one area folder
 *
 * Tests (*.test.*, *.spec.*, and tests/, e2e/, scripts/ paths) are
 * listed under testRefs and never decide the class. Type-only imports
 * (import type ...) are erased, so they neither bundle a namespace nor
 * count as a reference; the ar/ loader uses only type-only imports.
 *
 * Barrel: src/i18n/t.ts imports the en/ barrel at run time, and
 * en/index.ts globs every namespace eagerly. While that import is
 * there, every namespace sits in the core bundle whatever its class.
 * The barrel is reported under `barrel`, and summary.effectiveCoreBytes
 * and effectiveAreaBytes reflect it.
 *
 * Helpers (en/<name>-<x>.ts, hyphenated) are not namespaces: the
 * loader skips them. They are reported under `helpers` and left out of
 * the summary counts.
 *
 * Limits:
 *   - Dynamic keys are treated as core. A key built from a variable
 *     that has no namespace literal (t(`${x}.foo`)) cannot be tied to
 *     a namespace, so it is listed under unknownPrefixKeys instead.
 *   - A helper that builds the key without a literal is not detected.
 *   - Key counts are approximate: top-level keys only, by regex.
 *   - Text matching only: no TypeScript parse, no runtime tracing.
 *   - Files over 2 MB are skipped (minified or generated).
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const ROOT = process.cwd();
const WEB = "apps/web";
const SRC = `${WEB}/src`;
const EN = `${SRC}/i18n/en`;
const SCAN = ["apps", "packages", "e2e", "scripts"];
const SKIP = new Set([
  "node_modules", ".git", "dist", "build", "coverage",
  "test-results", "playwright-report", ".vite", "media",
]);
const TEST_DIRS = new Set(["tests", "__tests__", "e2e", "scripts"]);
const CODE = /\.(m|c)?(t|j)sx?$/;
const SHARED = new Set([
  "App.tsx", "main.tsx", "i18n", "ui", "shell", "nav",
  "kernel", "components", "lib", "theme", "session", "api",
  "demo", "tenant", "monitor",
]);
const MAX_FILE = 2 * 1024 * 1024;
const LIST = 8;

/** Every code file below the scan roots, with its text. */
function walk(dir, out) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    if (e.isDirectory()) {
      if (!SKIP.has(e.name)) walk(join(dir, e.name), out);
    } else if (e.isFile() && CODE.test(e.name)) {
      out.push(join(dir, e.name));
    }
  }
  return out;
}

function loadFiles() {
  const files = [];
  for (const dir of SCAN) {
    const abs = join(ROOT, dir);
    if (!existsSync(abs)) continue;
    for (const full of walk(abs, [])) {
      if (statSync(full).size > MAX_FILE) continue;
      const rel = relative(ROOT, full).split(sep).join("/");
      files.push({ rel, text: readFileSync(full, "utf8") });
    }
  }
  return files;
}

/** Where a file sits: a kind, and for code an area name. */
function classify(rel) {
  const parts = rel.split("/");
  if (/\.(test|spec)\./.test(parts.at(-1))) return { kind: "test" };
  if (parts.some((p) => TEST_DIRS.has(p))) return { kind: "test" };
  if (!rel.startsWith(`${SRC}/`)) return { kind: "code", area: "OUTSIDE" };
  if (rel.startsWith(`${EN}/`)) return { kind: "def" };
  const inner = rel.slice(SRC.length + 1).split("/");
  if (inner.length === 1) return { kind: "code", area: "SHARED" };
  if (inner[0] === "i18n") {
    return { kind: "code", area: "SHARED", loader: inner[1] !== "ar" };
  }
  if (SHARED.has(inner[0])) return { kind: "code", area: "SHARED" };
  return { kind: "code", area: inner[0] };
}

/**
 * Module specifiers in a file. `typeOnly` marks `import type` and
 * `export type`; `dynamic` marks import(), require() and glob calls.
 */
function importsOf(text) {
  const out = [];
  const add = (typeOnly, spec, dynamic = false) => {
    out.push({ spec, typeOnly, dynamic });
  };
  const fromRe =
    /\b(import|export)\s+(type\s+)?[^;'"`]*?\bfrom\s*(["'])([^"'\n]+)\3/g;
  for (const m of text.matchAll(fromRe)) add(!!m[2], m[4]);
  const sideRe = /\bimport\s*(["'])([^"'\n]+)\1/g;
  for (const m of text.matchAll(sideRe)) add(false, m[2]);
  const callRe = /\b(?:import|require)\s*\(\s*(["'])([^"'\n]+)\1/g;
  for (const m of text.matchAll(callRe)) add(false, m[2], true);
  const globRe = /\bimport\.meta\.glob\s*\(\s*\[?\s*(["'])([^"'\n]+)\1/g;
  for (const m of text.matchAll(globRe)) add(false, m[2], true);
  return out;
}

/** Resolves a relative specifier against the loaded src texts. */
function resolveSpec(fromRel, spec, texts) {
  if (!spec.startsWith(".")) return null;
  const dir = fromRel.split("/").slice(0, -1);
  const stem = spec.replace(/\.js$/, "");
  for (const part of stem.split("/")) {
    if (part === "..") dir.pop();
    else if (part !== "." && part !== "") dir.push(part);
  }
  const base = dir.join("/");
  const tries = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"];
  return tries.map((e) => base + e).find((p) => texts.has(p)) ?? null;
}

/** Files reached from main.tsx by static, runtime imports only. */
function staticClosure(texts) {
  const start = `${SRC}/main.tsx`;
  const seen = new Set();
  const queue = texts.has(start) ? [start] : [];
  while (queue.length > 0) {
    const rel = queue.pop();
    if (seen.has(rel)) continue;
    seen.add(rel);
    for (const i of importsOf(texts.get(rel))) {
      if (i.typeOnly || i.dynamic) continue;
      const to = resolveSpec(rel, i.spec, texts);
      if (to && !seen.has(to)) queue.push(to);
    }
  }
  return seen;
}

/** For an import of the en tree: a namespace, the barrel, or null. */
function enTarget(spec) {
  if (!/^\.|\/i18n\//.test(spec)) return null;
  const one = /(?:^|\/)en\/([A-Za-z0-9_-]+)(?:\.ts)?$/.exec(spec);
  if (one) return { ns: one[1] };
  if (/\/en\/\*/.test(spec)) return { barrel: true };
  if (/(?:^|\/)en(?:\/index(?:\.ts)?)?$/.test(spec)) {
    return { barrel: true };
  }
  return null;
}

function esc(s) {
  return s.replace(/[^A-Za-z0-9]/g, "\\$&");
}

/** Literal `"ns.` and dynamic `"ns."+x`, `ns.${x}`, `${ns}` forms. */
function patterns(name) {
  const n = esc(name);
  return {
    lit: new RegExp(`(["'\`])${n}\\.`),
    dyn: new RegExp(
      `(["'\`])${n}\\.(["'\`]|\\$\\{)` +
        `|\\$\\{\\s*${n}\\s*\\}|\\b${n}\\s*\\+\\s*["'\`]\\.`,
    ),
  };
}

/** Top-level keys of `export const <ns> = { ... }`: two-space indent. */
function countKeys(text) {
  let n = 0;
  for (const line of text.split("\n")) {
    if (/^ {2}(?:"[^"]+"|'[^']+'|[A-Za-z_$][\w$]*)\s*:/.test(line)) n++;
  }
  return n;
}

function decide(rec) {
  const files = [...rec.code.entries()];
  const first = (pred) => files.find(([, info]) => pred(info));
  let hit = first((i) => i.loader);
  if (hit) return { class: "core", reason: `loader ref: ${hit[0]}` };
  hit = first((i) => i.area === "SHARED");
  if (hit) return { class: "core", reason: `shared ref: ${hit[0]}` };
  hit = first((i) => i.area === "OUTSIDE");
  if (hit) return { class: "core", reason: `outside src: ${hit[0]}` };
  hit = first((i) => i.direct);
  if (hit) return { class: "core", reason: `direct import: ${hit[0]}` };
  hit = first((i) => i.dyn);
  if (hit) return { class: "core", reason: `dynamic key: ${hit[0]}` };
  hit = first((i) => i.core);
  if (hit) {
    const reason = `referenced from core-static file: ${hit[0]}`;
    return { class: "core", reason };
  }
  const areas = [...new Set(files.map(([, i]) => i.area))].sort();
  if (areas.length > 1) {
    return { class: "core", reason: `two areas: ${areas.join(", ")}` };
  }
  if (areas.length === 0) return { class: "core", reason: "unreferenced" };
  return { class: "area", area: areas[0] };
}

function describe(rec, d, unit) {
  const paths = [...rec.code.keys()].sort();
  const infos = [...rec.code.values()];
  const areas = [...new Set(infos.map((i) => i.area))].sort();
  return {
    class: d.class,
    ...(d.class === "area" ? { area: d.area } : { reason: d.reason }),
    refs: paths.slice(0, LIST),
    refCount: paths.length,
    testRefs: [...rec.test].sort().slice(0, LIST),
    testRefCount: rec.test.size,
    areas,
    dynamic: infos.some((i) => i.dyn),
    directImport: infos.some((i) => i.direct),
    keys: unit.keys,
    bytes: unit.bytes,
  };
}

function newRec(name) {
  return {
    pats: patterns(name),
    code: new Map(),
    test: new Set(),
  };
}

function analyse() {
  const enDir = join(ROOT, EN);
  const units = readdirSync(enDir)
    .filter((f) => f.endsWith(".ts") && f !== "index.ts")
    .sort()
    .map((file) => {
      const name = file.slice(0, -3);
      const text = readFileSync(join(enDir, file), "utf8");
      return {
        name,
        helper: name.includes("-"),
        bytes: statSync(join(enDir, file)).size,
        keys: countKeys(text),
      };
    });
  const recs = new Map(units.map((u) => [u.name, newRec(u.name)]));
  const barrel = [];
  const unknown = new Set();
  const files = loadFiles();
  const texts = new Map(files.map((f) => [f.rel, f.text]));
  const closure = staticClosure(texts);

  for (const f of files) {
    const c = classify(f.rel);
    if (c.kind === "def") continue;
    const test = c.kind === "test";
    const runtime = importsOf(f.text).filter((i) => !i.typeOnly);
    const webFile = f.rel.startsWith(`${WEB}/`);
    if (webFile && runtime.some((i) => enTarget(i.spec)?.barrel)) {
      barrel.push({ file: f.rel, test });
    }
    if (!test && /\bt\(\s*`\$\{/.test(f.text)) unknown.add(f.rel);
    const direct = new Set(
      runtime.map((i) => enTarget(i.spec)?.ns).filter(Boolean),
    );
    for (const [name, rec] of recs) {
      const lit = rec.pats.lit.test(f.text);
      const dyn = rec.pats.dyn.test(f.text);
      if (!lit && !dyn && !direct.has(name)) continue;
      if (test) {
        rec.test.add(f.rel);
        continue;
      }
      rec.code.set(f.rel, {
        area: c.area,
        loader: !!c.loader,
        core: closure.has(f.rel),
        dyn,
        direct: direct.has(name),
      });
    }
  }

  const barrelFiles = (t) => [
    ...new Set(barrel.filter((b) => b.test === t).map((b) => b.file)),
  ].sort();
  const barrelBlocks = barrelFiles(false).length > 0;

  const namespaces = {};
  const helpers = {};
  const areaCounts = {};
  const areaBytes = {};
  let core = 0;
  let area = 0;
  let coreBytes = 0;
  let totalBytes = 0;
  for (const u of units) {
    const rec = recs.get(u.name);
    const d = decide(rec);
    const entry = describe(rec, d, u);
    if (u.helper) {
      helpers[u.name] = entry;
      continue;
    }
    namespaces[u.name] = entry;
    totalBytes += u.bytes;
    if (d.class === "area") {
      area++;
      areaCounts[d.area] = (areaCounts[d.area] ?? 0) + 1;
      areaBytes[d.area] = (areaBytes[d.area] ?? 0) + u.bytes;
    } else {
      core++;
      coreBytes += u.bytes;
    }
  }
  const areaTotal = Object.values(areaBytes).reduce((a, b) => a + b, 0);
  return {
    namespaces,
    helpers,
    summary: {
      namespaces: Object.keys(namespaces).length,
      helpers: Object.keys(helpers).length,
      core,
      area,
      areaCounts,
      areaBytes,
      coreBytes,
      totalBytes,
      staticClosureFiles: closure.size,
      barrelBlocks,
      effectiveCoreBytes: barrelBlocks ? totalBytes : coreBytes,
      effectiveAreaBytes: barrelBlocks ? 0 : areaTotal,
    },
    barrel: {
      blocks: barrelBlocks,
      runtimeImporters: barrelFiles(false),
      testImporters: barrelFiles(true),
    },
    unknownPrefixKeys: [...unknown].sort(),
  };
}

if (!existsSync(join(ROOT, EN))) {
  process.stderr.write(`Run from the repo root: ${EN} not found\n`);
  process.exit(1);
}
process.stdout.write(`${JSON.stringify(analyse(), null, 2)}\n`);
