import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluate, parseHeaders, run, sameHeaders } from "./headers-check.mjs";

const SAMPLE = `
services:
  - name: x
    headers:
      - path: /*
        name: Referrer-Policy
        value: no-referrer
      - path: /*
        name: Content-Security-Policy
        value: "default-src 'self'; frame-ancestors 'none'"
    other: 1
`;

test("parseHeaders reads path, name and unquoted value", () => {
  const hs = parseHeaders(SAMPLE);
  assert.equal(hs.length, 2);
  assert.equal(hs[1].value, "default-src 'self'; frame-ancestors 'none'");
});

test("evaluate reports missing required headers", () => {
  const r = evaluate(parseHeaders(SAMPLE));
  assert.ok(r.missing.includes("Strict-Transport-Security"));
  assert.ok(!r.missing.includes("frame-ancestors or X-Frame-Options"));
});

test("sameHeaders ignores order, not content", () => {
  const a = parseHeaders(SAMPLE);
  assert.ok(sameHeaders(a, [...a].reverse()));
  assert.ok(!sameHeaders(a, a.slice(1)));
});

test("the real blueprints carry the required headers, identically", () => {
  assert.deepEqual(run(), []);
});
