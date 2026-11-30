import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkShards, GROUPS, SHARDS }
  from "../apps/web/scripts/e2e-shards.mjs";
import { expand, parseArgs, playwrightArgs, summary }
  from "../apps/web/scripts/e2e-shard.mjs";

const WEB = fileURLToPath(new URL("../apps/web/", import.meta.url));
const specs = readdirSync(join(WEB, "e2e"))
  .filter((f) => f.endsWith(".spec.ts")).map((f) => `e2e/${f}`);

test("every spec file is in a shard", () => {
  const named = new Set(Object.values(SHARDS).flatMap((s) => s.files));
  const missing = specs.filter((f) => !named.has(f));
  assert.deepEqual(missing, []);
});

test("shards.d agrees with the spec files", () => {
  assert.deepEqual(checkShards(), []);
});

test("every file a shard names exists", () => {
  for (const [name, s] of Object.entries(SHARDS)) {
    for (const f of s.files) {
      assert.ok(existsSync(join(WEB, f)), `${name}: ${f} is missing`);
    }
  }
});

test("every shard has a group, a time limit and files", () => {
  for (const [name, s] of Object.entries(SHARDS)) {
    assert.ok(GROUPS.includes(s.group), `${name}: group ${s.group}`);
    assert.ok(s.timeoutMin > 0 && s.timeoutMin <= 120, `${name}: limit`);
    assert.ok(s.files.length > 0, `${name}: no files`);
  }
});

test("a shard name or group expands to its shards in order", () => {
  assert.deepEqual(expand("core"), ["core"]);
  assert.ok(expand("failopen").every((n) => SHARDS[n].group === "failopen"));
  assert.equal(expand("all").length, Object.keys(SHARDS).length);
  assert.throws(() => expand("nope"));
});

test("workers are capped and a limit is always passed", () => {
  const { flags } = parseArgs(["--workers=9", "--project=phone", "--",
    "--grep", "x"]);
  const args = playwrightArgs(SHARDS.core, flags, 20);
  assert.ok(args.includes("--workers=2"));
  assert.ok(args.includes("--global-timeout=1200000"));
  assert.ok(args.includes("--project=phone"));
  assert.ok(args.includes("--trace"));
  assert.equal(args[args.indexOf("--trace") + 1], "off");
  const one = playwrightArgs(SHARDS.core, parseArgs([]).flags, 20);
  assert.ok(one.includes("--workers=1"));
});

test("the Playwright summary lines are read", () => {
  const text = "  3 failed\n  2 skipped\n  40 passed (2.1m)\n";
  assert.deepEqual(summary(text), { failed: 3, skipped: 2, passed: 40 });
});
