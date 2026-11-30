import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { scanDir, scanText } from "./bundle-secret-scan.mjs";

// Fake values are assembled from pieces: no secret-like text is stored.
const pem = ["-----BEGIN ", "RSA PRIVATE", " KEY-----"].join("");
const aws = ["AK", "IA", "ABCDEFGHIJKLMNOP"].join("");
const sk = ["s", "k-", "a".repeat(24)].join("");
const ghp = ["gh", "p_", "b".repeat(36)].join("");
const jwt = ["eyJ", "hbGciOiJI", ".eyJ", "zdWIiOiIx", ".", "c".repeat(12)]
  .join("");
const hexv = "0123456789abcdef".repeat(3);

test("each secret shape is detected", () => {
  const cases = [[pem, "pem-private-key"], [aws, "aws-access-key-id"],
    [sk, "sk-token"], [ghp, "github-token"], [jwt, "jwt"],
    [`var apiSecret="${hexv}";`, "assigned-secret"]];
  for (const [text, rule] of cases) {
    assert.ok(scanText(text).some((h) => h.rule === rule), rule);
  }
});

test("reports never carry the full value", () => {
  for (const h of scanText(sk)) assert.ok(h.sample.length <= 15);
});

test("a directory scan fails on a hit and passes when clean", () => {
  const d = mkdtempSync(join(tmpdir(), "bss-"));
  try {
    mkdirSync(join(d, "assets"));
    writeFileSync(join(d, "assets", "a.js"), "const x = 1;\n");
    assert.deepEqual(scanDir(d), []);
    writeFileSync(join(d, "assets", "b.js"), `k="${aws}";`);
    const hits = scanDir(d);
    assert.equal(hits.length, 1);
    assert.equal(hits[0].file, join("assets", "b.js"));
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test("the allowlist silences an exact known-safe value", () => {
  assert.deepEqual(scanText(aws, new Set([aws])), []);
});
