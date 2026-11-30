// Slow end-to-end proof of the removal kit: every group, then the
// combined sets, each on a temporary copy of the repo. It takes many
// minutes and uses a lot of CPU, so it is skipped unless asked:
//   REMOVAL_KIT=1 node --test scripts/removal/kit-copy.test.mjs
// Narrow it with REMOVAL_KIT_ONLY=hr,sales (names or set names).
// It lives here, not in scripts/, so `pnpm lines:test` never runs it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { SETS, SINGLE, runOnCopy, table } from "./run-on-copy.mjs";

const on = process.env.REMOVAL_KIT === "1";
const only = (process.env.REMOVAL_KIT_ONLY ?? "").split(",")
  .filter(Boolean);
const all = [...SINGLE, ...Object.keys(SETS)];

for (const spec of all) {
  const skip = !on ? "set REMOVAL_KIT=1 to run" :
    only.length > 0 && !only.includes(spec) ? "not selected" : false;
  test(`kit on a copy: ${spec}`, { skip, timeout: 3_600_000 }, async () => {
    const rows = await runOnCopy(spec);
    console.log(table(rows));
    assert.ok(rows.length > 0);
    assert.deepEqual(rows.filter((r) => !r[1]).map((r) => r[0]), []);
  });
}
