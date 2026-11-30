import assert from "node:assert/strict";
import {
  existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { apply, closure } from "./remove-module.mjs";

const G = {
  finance: { group: "finance" },
  sales: { group: "sales", needs: ["finance"] },
  procurement: { group: "procurement", needs: ["finance"] },
  hr: { group: "hr" },
  payroll: { group: "payroll", needs: ["hr"] },
};

function tree(files) {
  const base = mkdtempSync(join(tmpdir(), "rm-kit-"));
  for (const [p, text] of Object.entries(files)) {
    mkdirSync(dirname(join(base, p)), { recursive: true });
    writeFileSync(join(base, p), text);
  }
  return base;
}
const quiet = (fn) => {
  const log = console.log;
  console.log = () => {};
  try { return fn(); } finally { console.log = log; }
};
const read = (b, p) => readFileSync(join(b, p), "utf8");

test("closure adds every group that needs a removed one", () => {
  assert.deepEqual(closure(G, ["finance"]).sort(),
    ["finance", "procurement", "sales"]);
  assert.deepEqual(closure(G, ["hr"]).sort(), ["hr", "payroll"]);
  assert.deepEqual(closure(G, ["sales"]), ["sales"]);
});

test("closure follows chains of needs", () => {
  const g = { a: { group: "a" }, b: { group: "b", needs: ["a"] },
    c: { group: "c", needs: ["b"] } };
  assert.deepEqual(closure(g, ["a"]).sort(), ["a", "b", "c"]);
});

test("apply deletes, strips and edits", () => {
  const base = tree({
    "a/gone/x.ts": "x", "a/keep.ts": "line1\nDROP me\nline3\n",
    "a/edit.ts": "hello world",
  });
  const groups = { g: { group: "g", delete: ["a/gone"],
    strip: [{ file: "a/keep.ts", pattern: "^DROP.*\\n" }],
    edits: [{ file: "a/edit.ts", find: "world", replace: "there" }] } };
  quiet(() => apply(base, ["g"], groups, false));
  assert.equal(existsSync(join(base, "a/gone")), false);
  assert.equal(read(base, "a/keep.ts"), "line1\nline3\n");
  assert.equal(read(base, "a/edit.ts"), "hello there");
  rmSync(base, { recursive: true });
});

test("a missing path is skipped, not an error", () => {
  const base = tree({ "a.ts": "x" });
  const groups = { g: { group: "g", delete: ["nope"],
    strip: [{ file: "nope.ts", pattern: "x" }],
    edits: [{ file: "nope.ts", find: "x" }] } };
  quiet(() => apply(base, ["g"], groups, false));
  assert.equal(read(base, "a.ts"), "x");
  rmSync(base, { recursive: true });
});

test("a strip that matches nothing throws unless optional", () => {
  const base = tree({ "a.ts": "abc" });
  const bad = { g: { group: "g",
    strip: [{ file: "a.ts", pattern: "zzz" }] } };
  assert.throws(() => quiet(() => apply(base, ["g"], bad, false)),
    /strip matched nothing/);
  const ok = { g: { group: "g",
    strip: [{ file: "a.ts", pattern: "zzz", optional: true }] } };
  quiet(() => apply(base, ["g"], ok, false));
  rmSync(base, { recursive: true });
});

test("an edit that matches nothing throws", () => {
  const base = tree({ "a.ts": "abc" });
  const bad = { g: { group: "g",
    edits: [{ file: "a.ts", find: "zzz", replace: "y" }] } };
  assert.throws(() => quiet(() => apply(base, ["g"], bad, false)),
    /edit matched nothing/);
  rmSync(base, { recursive: true });
});

test("apply of an unknown group throws", () => {
  const base = tree({ "a.ts": "x" });
  assert.throws(() => quiet(() => apply(base, ["zz"], G, false)),
    /no group/);
  rmSync(base, { recursive: true });
});

test("prune deletes a test whose import no longer resolves", () => {
  const base = tree({
    "apps/web/src/mod/a.ts": "export const a = 1;\n",
    "apps/web/src/other.ts": "export const o = 1;\n",
    "apps/web/tests/unit/a.test.ts":
      'import { a } from "../../src/mod/a";\n',
    "apps/web/tests/unit/o.test.ts":
      'import { o } from "../../src/other";\n',
  });
  const groups = { g: { group: "g", delete: ["apps/web/src/mod"] } };
  quiet(() => apply(base, ["g"], groups, false));
  assert.equal(existsSync(join(base, "apps/web/tests/unit/a.test.ts")),
    false);
  assert.equal(existsSync(join(base, "apps/web/tests/unit/o.test.ts")),
    true);
  rmSync(base, { recursive: true });
});

test("a dry run changes nothing", () => {
  const base = tree({
    "apps/web/src/mod/a.ts": "export const a = 1;\n",
    "apps/web/tests/unit/a.test.ts":
      'import { a } from "../../src/mod/a";\n',
    "e.ts": "hello",
  });
  const groups = { g: { group: "g", delete: ["apps/web/src/mod"],
    edits: [{ file: "e.ts", find: "hello", replace: "bye" }] } };
  quiet(() => apply(base, ["g"], groups, true));
  assert.equal(existsSync(join(base, "apps/web/src/mod/a.ts")), true);
  assert.equal(read(base, "e.ts"), "hello");
  assert.equal(existsSync(join(base, "apps/web/tests/unit/a.test.ts")),
    true);
  rmSync(base, { recursive: true });
});
