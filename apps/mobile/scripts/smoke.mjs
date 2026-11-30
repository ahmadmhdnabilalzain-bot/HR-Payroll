import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SKIP = new Set(["node_modules", "dist", ".expo"]);
const CODE = /\.(ts|tsx|js|jsx|mjs)$/;
const MAX = 80;
const CLOCK_CALLS = ["Date" + ".now(", "new " + "Date("];

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...walk(path));
    else out.push(path);
  }
  return out;
}

const rel = (p) => relative(ROOT, p).split(sep).join("/");
const isTest = (r) => /\.test\.(ts|tsx|mjs)$/.test(r);

function readJson(name) {
  try {
    return { json: JSON.parse(readFileSync(join(ROOT, name), "utf8")) };
  } catch (e) {
    return { error: `${name}: ${e.message}` };
  }
}

function checkJsonParses() {
  const errors = ["app.json", "eas.json"]
    .map((n) => readJson(n).error).filter(Boolean);
  return errors;
}

function checkBundleIds() {
  const { json, error } = readJson("app.json");
  if (error) return [error];
  const ids = [json?.expo?.ios?.bundleIdentifier,
    json?.expo?.android?.package];
  return ids.filter((id) => !String(id).includes("com.example.mubinflow"))
    .map((id) => `bundle id is not a placeholder: ${id}`);
}

function clockAllowed(r) {
  return r.startsWith("src/platform/") || /^index\.tsx?$/.test(r)
    || isTest(r) || r === "scripts/smoke.mjs";
}

function checkNoDirectClock(files) {
  const errors = [];
  for (const f of files.filter((p) => CODE.test(p))) {
    const r = rel(f);
    if (clockAllowed(r)) continue;
    const lines = readFileSync(f, "utf8").split("\n");
    lines.forEach((line, i) => {
      if (CLOCK_CALLS.some((c) => line.includes(c))) {
        errors.push(`${r}:${i + 1} reads the system clock`);
      }
    });
  }
  return errors;
}

function checkLineLength(files) {
  const errors = [];
  for (const f of files) {
    const r = rel(f);
    if (!r.startsWith("src/") || isTest(r)) continue;
    readFileSync(f, "utf8").split("\n").forEach((line, i) => {
      if (line.replace(/\r$/, "").length > MAX) {
        errors.push(`${r}:${i + 1} is over ${MAX} characters`);
      }
    });
  }
  return errors;
}

function run() {
  const files = walk(ROOT);
  const checks = [
    ["app.json and eas.json parse", checkJsonParses()],
    ["bundle ids are placeholders", checkBundleIds()],
    ["no direct clock reads", checkNoDirectClock(files)],
    ["src lines at most 80 characters", checkLineLength(files)],
  ];
  let failed = false;
  for (const [name, errors] of checks) {
    console.log(`${errors.length === 0 ? "PASS" : "FAIL"}  ${name}`);
    for (const e of errors) console.log(`      ${e}`);
    if (errors.length > 0) failed = true;
  }
  process.exit(failed ? 1 : 0);
}

run();
