import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

/**
 * Security review findings 6 and 8, and the code review's deployment
 * gaps: what the repository itself must keep true (pinned actions and
 * image, secret files ignored, headers on the static site).
 */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(ROOT, path), "utf8");

function filesUnder(dir) {
  const out = [];
  for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const rel = join(dir, e.name);
    if (e.isDirectory()) out.push(...filesUnder(rel));
    else if (/\.ya?ml$/.test(e.name)) out.push(rel);
  }
  return out;
}

test("every third-party action is pinned to a commit SHA", () => {
  const files = filesUnder(".github");
  assert.ok(files.length >= 2);
  let seen = 0;
  for (const f of files) {
    // A quoted value may be folded with a backslash line break.
    const text = read(f).replace(/\\\n\s*/g, "");
    for (const m of text.matchAll(/^\s*-?\s*uses:\s*"?([^\s"]+)/gm)) {
      const ref = m[1];
      if (ref.startsWith("./")) continue;
      seen += 1;
      assert.match(ref, /@[0-9a-f]{40}$/, `${f}: ${ref} is not a SHA`);
    }
  }
  assert.ok(seen >= 4, "no third-party actions found: pattern broke");
});

test("the base image is pinned by digest, in the Dockerfile and compose",
  () => {
    const docker = read("deploy/Dockerfile")
      .replace(/\\\n/g, "");
    assert.match(docker, /^ARG NODE_IMAGE=\S+@sha256:[0-9a-f]{64}$/m);
    const compose = read("deploy/docker-compose.yml")
      .replace(/\\\n\s*/g, "");
    assert.match(compose, /NODE_IMAGE: .*@sha256:[0-9a-f]{64}/);
    const a = /ARG NODE_IMAGE=\S+@(sha256:[0-9a-f]{64})/.exec(docker)[1];
    const b = /NODE_IMAGE: .*@(sha256:[0-9a-f]{64})/.exec(compose)[1];
    assert.equal(a, b, "Dockerfile and compose name different digests");
  });

test("environment files are ignored; only the examples are tracked", () => {
  const lines = read(".gitignore").split("\n").map((l) => l.trim());
  for (const rule of [".env", ".env.*", "!.env.example"]) {
    assert.ok(lines.includes(rule), `.gitignore lacks ${rule}`);
  }
  assert.ok(lines.indexOf("!.env.example") > lines.indexOf(".env.*"));
});

/** The headers block of the static site, as name to value pairs. */
function siteHeaders(file) {
  const text = read(file);
  const start = text.indexOf("            headers:");
  assert.ok(start > 0, `${file} has no headers block`);
  const out = [];
  const re = /- path: (\S+)\s+name: (\S+)\s+value: (.+)/g;
  for (const m of text.slice(start).matchAll(re)) {
    out.push({ path: m[1], name: m[2],
      value: m[3].trim().replace(/^"(.*)"$/, "$1") });
  }
  return out;
}

const valueOf = (hs, name) => hs.find((h) => h.name === name)?.value;

test("the static site sends a CSP, framing, transport and feature headers",
  () => {
    const hs = siteHeaders("render.yaml");
    const csp = valueOf(hs, "Content-Security-Policy");
    assert.ok(csp, "no Content-Security-Policy");
    for (const d of ["default-src 'self'", "script-src 'self'",
      "object-src", "base-uri 'self'", "form-action 'self'",
      "frame-ancestors 'none'"]) {
      assert.ok(csp.includes(d), `CSP lacks ${d}`);
    }
    // No inline or eval script, no wildcard source anywhere.
    const script = /script-src ([^;]*)/.exec(csp)[1];
    assert.ok(!/unsafe-|\*|https?:/.test(script), `script-src: ${script}`);
    assert.ok(!/(^|\s)\*(\s|;|$)/.test(csp), "CSP has a wildcard source");
    assert.match(valueOf(hs, "Strict-Transport-Security"),
      /^max-age=\d{7,}/);
    assert.equal(valueOf(hs, "X-Content-Type-Options"), "nosniff");
    assert.equal(valueOf(hs, "Referrer-Policy"), "no-referrer");
    const perm = valueOf(hs, "Permissions-Policy");
    for (const f of ["camera", "microphone", "geolocation", "payment"]) {
      assert.ok(perm.includes(`${f}=`), `Permissions-Policy lacks ${f}`);
    }
    // The clock and voice note screens use these; others stay off.
    assert.ok(!/(camera|microphone|geolocation)=\(\*\)/.test(perm));
  });

test("the live blueprint carries the same headers as render.yaml", () => {
  assert.deepEqual(siteHeaders("render.live.yaml"),
    siteHeaders("render.yaml"));
});

const PG_DIGEST = /postgres:16-bookworm@(sha256:[0-9a-f]{64})/;

test("the postgres image is pinned by digest, in CI and compose", () => {
  const ci = read(".github/workflows/ci.yml").replace(/\\\n\s*/g, "");
  const compose = read("deploy/docker-compose.yml")
    .replace(/\\\n\s*/g, "");
  const a = PG_DIGEST.exec(ci);
  const b = PG_DIGEST.exec(compose);
  assert.ok(a, "ci.yml postgres image is not tag@digest");
  assert.ok(b, "docker-compose.yml postgres image is not tag@digest");
  assert.equal(a[1], b[1], "CI and compose name different digests");
  assert.ok(!/image:\s*"?postgres:[^@\s"]*["\s]/.test(ci + compose),
    "an unpinned postgres image remains");
  assert.ok(read("docs/ops/ci-hardening.md").includes(a[1]),
    "the digest is not recorded in docs/ops/ci-hardening.md");
});

test("the CodeQL init and analyze steps use one pinned commit", () => {
  const ci = read(".github/workflows/ci.yml").replace(/\\\n\s*/g, "");
  const refs = [...ci.matchAll(/codeql-action\/(init|analyze)@(\S+?)"/g)];
  assert.equal(refs.length, 2);
  assert.match(refs[0][2], /^[0-9a-f]{40}$/);
  assert.equal(refs[0][2], refs[1][2]);
});

test("security-events: write is granted to the SAST job only", () => {
  const ci = read(".github/workflows/ci.yml");
  assert.equal(ci.match(/security-events:\s*write/g)?.length, 1);
  const top = ci.slice(0, ci.indexOf("\njobs:"));
  assert.ok(!top.includes("security-events"));
  const sast = ci.slice(ci.indexOf("\n  sast:"),
    ci.indexOf("\n  browser-smoke:"));
  assert.match(sast, /security-events:\s*write/);
});

test("the audit job fails on high and never ignores registry errors",
  () => {
    const ci = read(".github/workflows/ci.yml");
    assert.match(ci, /pnpm audit --prod --audit-level=high\s*$/m);
    assert.ok(!ci.includes("--ignore-registry-errors"));
  });
