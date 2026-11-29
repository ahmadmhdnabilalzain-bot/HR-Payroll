import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import {
  audit,
  BASELINE,
  countText,
  flatten,
  format,
  PACKAGES,
  rises,
} from "./audit-tenant-words.mjs";

const base = JSON.parse(readFileSync(BASELINE, "utf8"));

test("counts each pattern as grep -o would", () => {
  const c = countText("Zarqan Demo Bank pays the bank's WPS file, the bank");
  assert.equal(c.zarqan, 1);
  assert.equal(c.demoBank, 1);
  assert.equal(c.theBank, 2);
  assert.equal(c.bankPossessive, 1);
  assert.equal(c.wps, 1);
  assert.equal(c.sif, 0);
});

test("a rise over the baseline is reported, a fall is not", () => {
  const now = { web: { zarqan: 3, wps: 1 } };
  assert.deepEqual(rises(now, { "web.zarqan": 2, "web.wps": 5 }),
    [{ key: "web.zarqan", was: 2, now: 3 }]);
  assert.deepEqual(rises(now, { "web.zarqan": 3, "web.wps": 1 }), []);
});

test("a package missing from the baseline starts at zero", () => {
  assert.deepEqual(rises({ tenant: { wps: 1 } }, {}),
    [{ key: "tenant.wps", was: 0, now: 1 }]);
});

test("audit reads a tree and ignores other file types", () => {
  const root = mkdtempSync(join(tmpdir(), "tw-"));
  const put = (f, t) => {
    mkdirSync(dirname(join(root, f)), { recursive: true });
    writeFileSync(join(root, f), t);
  };
  put("apps/web/src/a.ts", "Zarqan Zarqan");
  put("apps/web/src/b.md", "Zarqan");
  put("packages/api/src/x.ts", "the SIF file");
  const out = audit(root);
  assert.equal(out.web.zarqan, 2);
  assert.equal(out.api.sif, 1);
});

test("the baseline file is the format the script writes", () => {
  assert.equal(readFileSync(BASELINE, "utf8"), format(unflatten(base)));
});

test("the baseline names every package and has no stale key", () => {
  const keys = Object.keys(flatten(audit()));
  assert.deepEqual(Object.keys(base).sort(), keys.sort());
  assert.ok(Object.keys(PACKAGES).length > 0);
});

/** The ratchet: a hard-coded client word may not be added. */
test("no hard-coded client string count rose", () => {
  const up = rises(audit(), base);
  assert.deepEqual(up, [], "a count rose: use the tenant words instead " +
    "of a literal, or (reviewed) run `node scripts/audit-tenant-words.mjs" +
    " --update`. A fall is welcome: update the baseline too.");
});

function unflatten(flat) {
  const out = {};
  for (const [k, n] of Object.entries(flat)) {
    const [pkg, ...rest] = k.split(".");
    (out[pkg] ??= {})[rest.join(".")] = n;
  }
  return out;
}
