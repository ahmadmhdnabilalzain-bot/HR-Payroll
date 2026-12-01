import assert from "node:assert/strict";
import { test } from "node:test";
import { checkoutId, compareStamps, foreignServerMessage, makeStamp,
  parseStamp }
  from "../apps/web/scripts/build-stamp.mjs";

const WEB = "/repo/apps/web";
const A = makeStamp({ commit: "abc123", source: "abc123", web: WEB });

test("makeStamp gives exactly commit, source and web", () => {
  assert.deepEqual(A, { commit: "abc123", source: "abc123", web: WEB });
  assert.deepEqual(Object.keys(A), ["commit", "source", "web"]);
});

test("compareStamps is null when the stamps are equal", () => {
  assert.equal(compareStamps(A, { ...A }), null);
});

test("compareStamps names a differing commit and both values", () => {
  const msg = compareStamps(A, { ...A, commit: "def456" });
  assert.match(msg, /^commit differs/);
  assert.match(msg, /"abc123"/);
  assert.match(msg, /"def456"/);
  assert.doesNotMatch(msg, /source|web/);
});

test("compareStamps names a differing source", () => {
  const msg = compareStamps(A, { ...A, source: "abc123+9f8e7d6c5b4a" });
  assert.match(msg, /^source differs/);
  assert.match(msg, /"abc123\+9f8e7d6c5b4a"/);
  assert.doesNotMatch(msg, /commit|web/);
});

test("compareStamps names a differing web path", () => {
  const msg = compareStamps(A, { ...A, web: "/other/apps/web" });
  assert.match(msg, /^web differs/);
  assert.match(msg, /"\/repo\/apps\/web"/);
  assert.match(msg, /"\/other\/apps\/web"/);
  assert.doesNotMatch(msg, /commit|source/);
});

test("compareStamps names every field that differs", () => {
  const msg = compareStamps(A, { commit: "x", source: "y", web: "/z" });
  assert.match(msg, /commit differs/);
  assert.match(msg, /source differs/);
  assert.match(msg, /web differs/);
});

test("parseStamp reads a valid stamp back", () => {
  assert.deepEqual(parseStamp(JSON.stringify(A)), A);
});

test("parseStamp is null for garbage", () => {
  assert.equal(parseStamp("not json {"), null);
  assert.equal(parseStamp(""), null);
});

test("parseStamp is null for an HTML page", () => {
  const html = "<!doctype html><html><body>the app</body></html>";
  assert.equal(parseStamp(html), null);
});

test("parseStamp is null for a wrong shape", () => {
  assert.equal(parseStamp(JSON.stringify({ commit: "a" })), null);
  assert.equal(parseStamp(JSON.stringify([A])), null);
  assert.equal(parseStamp("null"), null);
  assert.equal(parseStamp("42"), null);
  const numeric = { commit: 1, source: "a", web: WEB };
  assert.equal(parseStamp(JSON.stringify(numeric)), null);
});

test("foreignServerMessage names the port it is given", () => {
  const msg = foreignServerMessage({ port: 4173,
    problems: ["commit differs: expected \"a\", got \"b\""] });
  assert.match(msg, /port 4173/);
  assert.match(msg, /commit differs: expected "a", got "b"/);
  assert.match(msg, /E2E_PORT/);
});

test("foreignServerMessage uses the port it is given, not a default", () => {
  const msg = foreignServerMessage({ port: 5999, problems: ["web differs"] });
  assert.match(msg, /port 5999/);
  assert.doesNotMatch(msg, /4173/);
});

test("checkoutId is a short hash, never the folder path", () => {
  const id = checkoutId("/home/someone/private/apps/web");
  assert.match(id, /^[0-9a-f]{16}$/);
  assert.equal(id, checkoutId("/home/someone/private/apps/web"));
  assert.notEqual(id, checkoutId("/elsewhere/apps/web"));
});
