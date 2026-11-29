import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { missingFiles, runProblem } from "./assert-tests-ran.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = join(ROOT, "scripts/assert-tests-ran.mjs");
const FILES = JSON.parse(readFileSync(
  join(ROOT, "scripts/pg-test-files.json"), "utf8"));

const file = (name, ...statuses) => ({ name: `/w/packages/api/${name}`,
  assertionResults: statuses.map((status) => ({ status })) });
const report = (...results) => ({ numTotalTests: 9, numPassedTests: 5,
  numFailedTests: 0, numPendingTests: 0, success: true,
  testResults: results });

test("the named list is every file that skips without PostgreSQL", () => {
  const found = execFileSync("grep", ["-rlE", "skipIf\\(!ADMIN_URL",
    "packages/api/tests"], { cwd: ROOT, encoding: "utf8" })
    .split("\n").filter(Boolean)
    .map((f) => f.replace("packages/api/", "")).sort();
  assert.deepEqual([...FILES].sort(), found,
    "scripts/pg-test-files.json is out of date");
});

test("a named file missing from the report is a problem", () => {
  const r = report(file("tests/a.test.ts", "passed"));
  assert.deepEqual(missingFiles(r, ["tests/a.test.ts"]), []);
  assert.match(missingFiles(r, ["tests/b.test.ts"])[0], /not in the report/);
});

test("a named file that only skipped fails, one that half-skipped ok",
  () => {
    const r = report(file("tests/a.test.ts", "skipped", "pending"),
      file("tests/b.test.ts", "passed", "skipped"));
    assert.match(missingFiles(r, ["tests/a.test.ts"])[0], /no test passed/);
    assert.deepEqual(missingFiles(r, ["tests/b.test.ts"]), []);
  });

test("a failed test in a named file is a problem", () => {
  const r = report(file("tests/a.test.ts", "passed", "failed"));
  assert.match(missingFiles(r, ["tests/a.test.ts"])[0], /failed/);
});

test("without a list, any skip fails; with one, skips are the list's job",
  () => {
    const r = { ...report(), numPendingTests: 2 };
    assert.match(runProblem(r, false), /not every test ran/);
    assert.equal(runProblem(r, true), null);
    assert.match(runProblem({ ...r, numPassedTests: 0 }, true), /no tests/);
  });

test("the command line exits 1 when a named file skipped", () => {
  const dir = mkdtempSync(join(tmpdir(), "ran-"));
  try {
    const rep = join(dir, "r.json");
    const list = join(dir, "l.json");
    writeFileSync(list, JSON.stringify(["tests/a.test.ts"]));
    writeFileSync(rep, JSON.stringify(
      report(file("tests/a.test.ts", "skipped"))));
    const bad = spawnSync("node", [SCRIPT, rep, "--require-files", list],
      { encoding: "utf8" });
    assert.equal(bad.status, 1);
    writeFileSync(rep, JSON.stringify(
      report(file("tests/a.test.ts", "passed"))));
    const ok = spawnSync("node", [SCRIPT, rep, "--require-files", list],
      { encoding: "utf8" });
    assert.equal(ok.status, 0, ok.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
