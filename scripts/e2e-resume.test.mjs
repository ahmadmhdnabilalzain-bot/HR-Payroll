import assert from "node:assert/strict";
import { appendFileSync, mkdirSync, mkdtempSync, renameSync, rmSync,
  writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { hashDir, passedFrom, shardStatus, sourceId, staleReason }
  from "../apps/web/scripts/e2e-shard.mjs";
import { passedKeys } from "../apps/web/e2e/progress.ts";

/**
 * `--resume` and a reused dist/ must never report a pass for old code:
 * a progress line counts only for the same source and the same build.
 */
const BUILT = { source: "aaa111", dist: "d1" };
const line = (shard, status, built = BUILT, extra = {}) =>
  JSON.stringify({ shard, status, ...built, ...extra });

test("--resume trusts a pass only for the same code and the same build",
  () => {
    const other = { source: "bbb222", dist: "d1" };
    const text = [line("core", "passed"),
      line("walks", "passed", other),
      line("quick", "passed", { source: "aaa111", dist: "d2" }),
      // an old line from before lines carried a source
      JSON.stringify({ shard: "old", status: "passed" }),
      line("part", "passed", BUILT, { partial: true }),
      line("fail", "passed"), line("fail", "failed")].join("\n");
    assert.deepEqual([...passedFrom(text, BUILT)], ["core"]);
    assert.deepEqual([...passedFrom(text, other)], ["walks"]);
  });

test("a later failure or a changed build withdraws an earlier pass", () => {
  const text = `${line("core", "passed")}\n${line("core", "failed")}\n`;
  assert.deepEqual([...passedFrom(text, BUILT)], []);
  const other = `${line("core", "passed")}\n` +
    `${line("core", "passed", { source: "zzz", dist: "d9" })}\n`;
  assert.deepEqual([...passedFrom(other, BUILT)], []);
});

test("a run where every test was skipped is not a pass", () => {
  const run = (o) => shardStatus({ timedOut: false, globalCut: false,
    code: 0, counts: {}, ...o });
  assert.equal(run({ counts: { passed: 3 } }), "passed");
  assert.equal(run({ counts: { skipped: 4 } }), "failed");
  assert.equal(run({ counts: { passed: 2, skipped: 1 } }), "passed");
  assert.equal(run({ code: 1, counts: { passed: 3 } }), "failed");
  assert.equal(run({ globalCut: true, counts: { passed: 3 } }), "timeout");
});

test("dist/ is rebuilt unless it was built from this code", () => {
  const ok = { stamp: { source: "s1", dist: "h1" }, source: "s1",
    dist: "h1" };
  assert.equal(staleReason(ok), null);
  assert.match(staleReason({ ...ok, source: "s2" }), /other code/);
  assert.match(staleReason({ ...ok, dist: "h2" }), /changed since/);
  assert.match(staleReason({ ...ok, stamp: null }), /not built by/);
  assert.match(staleReason({ ...ok, dist: null }), /no dist/);
});

test("the source id changes with an uncommitted edit", () => {
  const fake = (diff, loose) => (args) => ({ status: 0,
    stdout: args[0] === "rev-parse" ? "abc123\n"
      : args[0] === "diff" ? diff : loose });
  assert.equal(sourceId(fake("", "")), "abc123");
  const edited = sourceId(fake("-a\n+b\n", ""));
  assert.match(edited, /^abc123\+[0-9a-f]{12}$/);
  assert.notEqual(edited, sourceId(fake("-a\n+c\n", "")));
  assert.notEqual(sourceId(fake("", "new.ts\n")), "abc123");
  assert.equal(sourceId(() => ({ status: 1, stdout: "" })), "unknown");
});

test("hashDir sees a changed byte and a renamed file", () => {
  const dir = mkdtempSync(join(tmpdir(), "dist-"));
  try {
    assert.equal(hashDir(join(dir, "none")), null);
    mkdirSync(join(dir, "assets"));
    writeFileSync(join(dir, "index.html"), "one");
    writeFileSync(join(dir, "assets", "a.js"), "x");
    const first = hashDir(dir);
    writeFileSync(join(dir, "assets", "a.js"), "y");
    const second = hashDir(dir);
    assert.notEqual(first, second);
    renameSync(join(dir, "assets", "a.js"), join(dir, "assets", "b.js"));
    assert.notEqual(hashDir(dir), second);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a chunk pass from another run id is not skipped on resume", () => {
  const dir = mkdtempSync(join(tmpdir(), "prog-"));
  try {
    const file = join(dir, "walk.jsonl");
    const rec = (run, key) => appendFileSync(file, JSON.stringify(
      { key, status: "passed", routes: 1, findings: [], at: "t", run }) +
      "\n");
    rec("aaa:d1", "k1");
    rec("bbb:d1", "k2");
    appendFileSync(file, JSON.stringify({ key: "k3", status: "passed",
      routes: 1, findings: [], at: "t" }) + "\n");
    assert.deepEqual([...passedKeys(file, "aaa:d1")], ["k1"]);
    assert.deepEqual([...passedKeys(file, "bbb:d1")], ["k2"]);
    assert.deepEqual([...passedKeys(file, "")], ["k3"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
