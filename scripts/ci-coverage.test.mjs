import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

/** What CI must keep running; a package with tests cannot go unrun. */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ci = readFileSync(join(ROOT, ".github/workflows/ci.yml"), "utf8");

function packagesWithTests() {
  const out = [];
  for (const dir of ["packages", "apps"]) {
    for (const e of readdirSync(join(ROOT, dir))) {
      const file = join(ROOT, dir, e, "package.json");
      if (!existsSync(file)) continue;
      const pkg = JSON.parse(readFileSync(file, "utf8"));
      if (pkg.scripts?.test !== undefined) out.push(pkg.name);
    }
  }
  return out;
}

test("the unit matrix names every package that has a test script", () => {
  const m = /matrix:\s*\n\s*package:\s*\[([^\]]+)\]/.exec(ci);
  assert.ok(m, "no unit matrix found");
  const listed = m[1].split(",").map((s) => s.trim()).filter(Boolean);
  for (const name of packagesWithTests()) {
    const short = name.replace("@payroll/", "");
    assert.ok(listed.includes(short), `CI does not run ${name}`);
  }
});

test("CI builds the web app and checks the output", () => {
  assert.match(ci, /run: pnpm web:build/);
  assert.match(ci, /apps\/web\/dist\/index\.html/);
});

test("the PostgreSQL job runs the named files and asserts they ran", () => {
  assert.match(ci, /scripts\/pg-test-files\.json/);
  assert.match(ci, /assert-tests-ran\.mjs[^\n]*\n?[^\n]*--require-files/);
});

test("the audit, SAST and browser smoke jobs exist", () => {
  for (const job of ["audit", "sast", "browser-smoke"]) {
    assert.match(ci, new RegExp(`^  ${job}:`, "m"), `no ${job} job`);
  }
  assert.match(ci, /playwright test e2e\/smoke\.spec\.ts/);
  assert.match(ci, /--workers=1 --trace off/);
  assert.match(ci, /node scripts\/code-gate\.mjs/);
});
