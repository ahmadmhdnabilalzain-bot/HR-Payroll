/**
 * Fails when a Vitest JSON report shows skipped, failed or no tests.
 * The real-PostgreSQL suites skip themselves without DATABASE_URL,
 * which would otherwise give a green CI job that tested nothing.
 *
 *   node scripts/assert-tests-ran.mjs <vitest-json-report>
 *   node scripts/assert-tests-ran.mjs <report> --require-files <list>
 *
 * With --require-files, <list> is a JSON array of test file paths (see
 * scripts/pg-test-files.json). Every named file must appear in the
 * report with at least one passed test and none failed, so one file
 * running does not hide the others skipping. A file may still skip
 * part of itself (the two accrual files split their suites in halves),
 * so skipped tests are only counted against the named files that ran
 * nothing at all.
 */
import { readFileSync } from "node:fs";

/** Problems with the named files in a report (empty: all ran). */
export function missingFiles(report, files) {
  const problems = [];
  for (const file of files) {
    const hit = (report.testResults ?? []).filter((t) =>
      t.name === file || t.name.endsWith(`/${file}`));
    if (hit.length === 0) {
      problems.push(`${file}: not in the report`);
      continue;
    }
    const cases = hit.flatMap((t) => t.assertionResults ?? []);
    const count = (s) => cases.filter((a) => a.status === s).length;
    if (count("failed") > 0) problems.push(`${file}: a test failed`);
    else if (count("passed") === 0) {
      problems.push(`${file}: no test passed (${count("pending") +
        count("skipped")} skipped)`);
    }
  }
  return problems;
}

/** Summary problem for the whole run, or null. */
export function runProblem(r, allowSkips) {
  const skipped = (r.numPendingTests ?? 0) + (r.numTodoTests ?? 0);
  const summary = `${r.numPassedTests} passed, ${r.numFailedTests} ` +
    `failed, ${skipped} skipped of ${r.numTotalTests}`;
  if (r.numTotalTests === 0 || r.numPassedTests === 0) {
    return `no tests ran (${summary})`;
  }
  if ((!allowSkips && skipped > 0) || r.numFailedTests > 0 ||
    r.success === false) {
    return `not every test ran and passed (${summary})`;
  }
  return null;
}

function main(argv) {
  const path = argv[2];
  if (path === undefined) {
    console.error("usage: assert-tests-ran.mjs <vitest-json-report> " +
      "[--require-files <json-list>]");
    process.exit(2);
  }
  const r = JSON.parse(readFileSync(path, "utf8"));
  const at = argv.indexOf("--require-files");
  const files = at < 0 ? null
    : JSON.parse(readFileSync(argv[at + 1], "utf8"));
  const problem = runProblem(r, files !== null);
  const missing = files === null ? [] : missingFiles(r, files);
  if (problem !== null) console.error(problem);
  for (const m of missing) console.error(m);
  if (problem !== null || missing.length > 0) process.exit(1);
  console.log(`tests ran: ${r.numPassedTests} passed of ` +
    `${r.numTotalTests}` +
    (files === null ? "" : `; ${files.length} named files all ran`));
}

if (process.argv[1]?.endsWith("assert-tests-ran.mjs")) main(process.argv);
