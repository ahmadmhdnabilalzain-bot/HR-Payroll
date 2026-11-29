import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync,
  writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

/**
 * The API image copies a fixed list of files. A workspace package the
 * API imports but the Dockerfile does not copy makes `serve` die at
 * its first import (this happened with @payroll/monitor), so the list
 * is checked against what the code really imports.
 */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");

const dockerfile = read("deploy/Dockerfile").replace(/\\\n\s*/g, " ");
const copies = [...dockerfile.matchAll(/^COPY\s+(.+)$/gm)]
  .filter((m) => !m[1].includes("--from="))
  .map((m) => m[1].replace(/--\S+\s+/g, "").trim().split(/\s+/)
    .slice(0, -1))
  .flat();

function tsFiles(dir) {
  const out = [];
  for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const rel = join(dir, e.name);
    if (e.isDirectory()) out.push(...tsFiles(rel));
    else if (/\.tsx?$/.test(e.name)) out.push(rel);
  }
  return out;
}

const dirName = (name) => name.replace("@payroll/", "");
const workspaceDeps = (pkg, withDev) => {
  const j = JSON.parse(read(`packages/${pkg}/package.json`));
  const all = { ...j.dependencies, ...(withDev ? j.devDependencies : {}) };
  return Object.keys(all).filter((n) => n.startsWith("@payroll/"))
    .map(dirName);
};

/** Every workspace package the runtime needs, with its dependencies. */
function importedPackages() {
  const seen = new Set();
  const files = [...tsFiles("packages/api/src"),
    ...readdirSync(join(ROOT, "deploy")).filter((f) => f.endsWith(".ts"))
      .map((f) => join("deploy", f))];
  for (const f of files) {
    for (const m of read(f).matchAll(/from\s+"@payroll\/([a-z-]+)/g)) {
      seen.add(m[1]);
    }
  }
  const queue = [...seen];
  while (queue.length > 0) {
    for (const d of workspaceDeps(queue.pop(), false)) {
      if (!seen.has(d)) { seen.add(d); queue.push(d); }
    }
  }
  return seen;
}

test("every workspace package the API imports is copied (src)", () => {
  const imported = importedPackages();
  for (const must of ["contract", "engine", "monitor", "tenant", "wps"]) {
    assert.ok(imported.has(must), `scan broke: ${must} not found`);
  }
  for (const pkg of imported) {
    assert.ok(copies.includes(`packages/${pkg}/package.json`),
      `Dockerfile does not copy packages/${pkg}/package.json (deps stage)`);
    assert.ok(copies.includes(`packages/${pkg}/src`),
      `Dockerfile does not copy packages/${pkg}/src (runtime stage)`);
  }
});

test("the API's own workspace links are not left dangling", () => {
  for (const pkg of workspaceDeps("api", true)) {
    assert.ok(copies.includes(`packages/${pkg}/package.json`),
      `packages/${pkg}/package.json is not copied: its link dangles`);
  }
});

test("every file the Dockerfile copies exists in the repository", () => {
  for (const src of copies) {
    assert.ok(existsSync(join(ROOT, src)), `${src} does not exist`);
  }
});

test("serve.ts and main.ts share one start function", () => {
  const main = read("packages/api/src/main.ts");
  const serveTs = read("deploy/serve.ts");
  for (const src of [main, serveTs]) {
    assert.match(src, /startServer/);
    assert.doesNotMatch(src, /@hono\/node-server|createApp\(/,
      "an entry point builds its own server again");
  }
  const shared = read("packages/api/src/start-server.ts");
  for (const part of ["initServerMonitor", "withHealth", "SIGTERM"]) {
    assert.ok(shared.includes(part), `start-server.ts lacks ${part}`);
  }
});

test("the image health check asks the database-checking route", () => {
  assert.match(dockerfile, /HEALTHCHECK[^\n]*\/readyz/);
});

test("entrypoint.sh reaches every maintenance command", () => {
  // Run the real script from the repository root, with an empty
  // environment: it must stop in check-env (exit 1, names the missing
  // variables), not in the usage branch (exit 2).
  const dir = mkdtempSync(join(tmpdir(), "entry-"));
  try {
    const script = read("deploy/entrypoint.sh").replace("cd /app",
      `cd ${JSON.stringify(ROOT)}`);
    const path = join(dir, "entrypoint.sh");
    writeFileSync(path, script, { mode: 0o755 });
    for (const cmd of ["rotate-master-key", "jobs", "sweep-files",
      "purge-wfh", "migrate", "serve"]) {
      const r = spawnSync("sh", [path, cmd],
        { encoding: "utf8", env: { PATH: process.env.PATH } });
      assert.equal(r.status, 1, `${cmd}: ${r.stdout}${r.stderr}`);
      assert.match(`${r.stdout}${r.stderr}`, /DATABASE_URL is required/);
    }
    const bad = spawnSync("sh", [path, "nonsense"], { encoding: "utf8" });
    assert.equal(bad.status, 2);
    for (const cmd of ["rotate-master-key", "jobs", "sweep-files",
      "purge-wfh"]) {
      assert.match(bad.stderr, new RegExp(cmd));
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
