import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { findViolations, scanText, shippedFiles } from "./code-gate.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

test("flags eval, new Function and child_process", () => {
  const ids = (s) => scanText(s).map((h) => h.rule);
  assert.deepEqual(ids("eval('1')"), ["eval"]);
  assert.deepEqual(ids("x = new Function('a')"), ["new-function"]);
  assert.deepEqual(ids('import "node:child_process";'),
    ["child_process"]);
});

test("ignores comments and look-alikes", () => {
  assert.deepEqual(scanText(" * trying `new Function(\"\")`"), []);
  assert.deepEqual(scanText("// eval(x)"), []);
  assert.deepEqual(scanText("retrieval(x); obj.eval(y)"), []);
});

test("the shipped tree is scanned and clean", () => {
  assert.ok(shippedFiles(ROOT).length > 50, "scan found too little");
  assert.deepEqual(findViolations(ROOT), []);
});
