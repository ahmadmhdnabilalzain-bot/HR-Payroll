import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdtempSync, readdirSync, readFileSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

/**
 * Static tests for scripts/ops/*.sh: syntax, help, dry-run default,
 * refusal of placeholders, and no secret-looking text. Nothing here
 * touches a network, Docker or a database.
 */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(ROOT, "scripts", "ops");
const SCRIPTS = readdirSync(DIR).filter(
  (f) => f.endsWith(".sh") && f !== "lib.sh");
const tmp = mkdtempSync(join(tmpdir(), "ops-scripts-"));

function sh(script, args, env = {}) {
  const r = spawnSync("bash", [join(DIR, script), ...args], {
    encoding: "utf8",
    env: { PATH: process.env.PATH, HOME: tmp, ...env },
  });
  return { code: r.status, out: r.stdout + r.stderr };
}
function file(name, text) {
  const p = join(tmp, name);
  writeFileSync(p, text);
  return p;
}

const GOOD_KEY = Buffer.alloc(32, 7).toString("base64");
const OLD_KEY = Buffer.alloc(32, 9).toString("base64");
const installEnv = file("install.env", [
  "GLITCHTIP_IMAGE=registry.fictional.test/glitchtip:1",
  "GLITCHTIP_POSTGRES_IMAGE=registry.fictional.test/pg:1",
  "POSTGRES_PASSWORD=fictional-db-pass-1",
  "SECRET_KEY=fictional-key-1", "EMAIL_URL=consolemail://",
  "DEFAULT_FROM_EMAIL=alerts@fictional.test",
  "GLITCHTIP_DOMAIN=https://monitor.fictional.test",
  "GLITCHTIP_RETENTION_DAYS=36500",
  "GLITCHTIP_ENABLE_DUCKDB=true",
  "GLITCHTIP_COLD_STORAGE_BUCKET=fictional-bucket",
  "GLITCHTIP_COLD_STORAGE_CLEANUP_ENABLED=false", ""].join("\n"));
const placeholderEnv = file("ph.env", "SECRET_KEY=CHANGE_ME\n");

test("scripts exist and pass bash -n", () => {
  assert.ok(SCRIPTS.length >= 5, SCRIPTS.join());
  for (const s of [...SCRIPTS, "lib.sh"]) {
    const r = spawnSync("bash", ["-n", join(DIR, s)], {
      encoding: "utf8" });
    assert.equal(r.status, 0, `${s}: ${r.stderr}`);
  }
});

test("every script uses strict mode and --apply, dry-run default", () => {
  for (const s of SCRIPTS) {
    const t = readFileSync(join(DIR, s), "utf8");
    assert.match(t, /^set -euo pipefail$/m, s);
    assert.match(t, /--apply\)\s*APPLY=1/, s);
    assert.match(t, /--help/, s);
  }
  assert.match(readFileSync(join(DIR, "lib.sh"), "utf8"), /^APPLY=0$/m);
});

test("--help exits 0 and prints usage", () => {
  for (const s of SCRIPTS) {
    const r = sh(s, ["--help"]);
    assert.equal(r.code, 0, s);
    assert.match(r.out, /Usage:/, s);
  }
});

test("no arguments is a usage error (exit 2)", () => {
  for (const s of SCRIPTS) assert.equal(sh(s, []).code, 2, s);
});

test("install dry-run prints would-run lines and runs nothing", () => {
  const r = sh("glitchtip-install.sh", ["--env-file", installEnv]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /dry-run/);
  assert.match(r.out, /would run: docker compose .* up -d/);
  assert.doesNotMatch(r.out, /fictional-db-pass-1|fictional-key-1/);
});

test("install refuses placeholders and cleanup=true", () => {
  const a = sh("glitchtip-install.sh", ["--env-file", placeholderEnv]);
  assert.equal(a.code, 2);
  assert.match(a.out, /SECRET_KEY is unset or still a placeholder/);
  const bad = file("bad.env", readFileSync(installEnv, "utf8")
    .replace("CLEANUP_ENABLED=false", "CLEANUP_ENABLED=true"));
  assert.equal(sh("glitchtip-install.sh",
    ["--env-file", bad]).code, 1);
});

test("projects dry-run lists would-POST per client", () => {
  const clients = file("clients.txt", "# c\nalpha-co\nbeta-ltd\n");
  const env = {
    GLITCHTIP_URL: "https://monitor.fictional.test",
    GLITCHTIP_PROJECT_LIST_PATH: "/fictional/list/",
    GLITCHTIP_PROJECT_CREATE_PATH: "/fictional/create/",
  };
  const r = sh("glitchtip-projects.sh", ["--clients", clients], env);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /would POST .*alpha-co/);
  assert.match(r.out, /would POST .*beta-ltd/);
  const none = sh("glitchtip-projects.sh", ["--clients", clients]);
  assert.equal(none.code, 2);
  assert.match(none.out, /GLITCHTIP_URL/);
  const badClients = file("bc.txt", "Bad Slug\n");
  assert.equal(sh("glitchtip-projects.sh",
    ["--clients", badClients], env).code, 1);
  // apply without a token refuses before any network call
  const ap = sh("glitchtip-projects.sh",
    ["--clients", clients, "--apply"], env);
  assert.equal(ap.code, 2);
  assert.match(ap.out, /GLITCHTIP_API_TOKEN/);
});

test("uptime dry-run prints would-GET; placeholder refused", () => {
  const urls = file("urls.txt",
    "api https://api.fictional.test/healthz\n" +
    "web https://app.fictional.test/\n");
  const r = sh("uptime-checks.sh", ["--urls", urls]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /would GET api https:/);
  const ph = file("ph.txt", "api https://CHANGE_ME/healthz\n");
  assert.equal(sh("uptime-checks.sh", ["--urls", ph]).code, 2);
});

test("uptime --apply exits 1 when a check fails", () => {
  const urls = file("dead.txt", "dead http://127.0.0.1:9/\n");
  const r = sh("uptime-checks.sh",
    ["--urls", urls, "--apply", "--timeout", "2"]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /FAIL dead/);
});

test("rotate dry-run checks keys and prints the plan", () => {
  const env = file("rot.env", [
    `PAYROLL_MASTER_KEY=${GOOD_KEY}`,
    `PAYROLL_MASTER_KEY_PREVIOUS=${OLD_KEY}`,
    "JOBS_LIST_DATABASE_URL=postgres://u:p@db.fictional.test/x",
    "DATABASE_URL=postgres://u:p@db.fictional.test/x",
    "RECEIPTS_DIR=/var/fictional", ""].join("\n"));
  const r = sh("rotate-master-key.sh", ["--env-file", env]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /would run .*rotate-master-key/);
  assert.match(r.out, /pending 0/);
  assert.doesNotMatch(r.out, new RegExp(GOOD_KEY.replace(/\+/g, "\\+")));
  const same = file("same.env", readFileSync(env, "utf8").replace(
    OLD_KEY, GOOD_KEY));
  assert.equal(sh("rotate-master-key.sh",
    ["--env-file", same]).code, 1);
  assert.equal(sh("rotate-master-key.sh",
    ["--env-file", placeholderEnv]).code, 2);
});

test("preflight dry-run prints command; apply reports a fail", () => {
  const r = sh("ops-preflight.sh", ["--env-file", installEnv]);
  assert.equal(r.code, 0);
  assert.match(r.out, /would run: node deploy\/check-env\.mjs/);
  const weak = file("weak.env", "POSTGRES_PASSWORD=short\n");
  const a = sh("ops-preflight.sh",
    ["--env-file", weak, "--apply"]);
  assert.equal(a.code, 1, a.out);
  assert.match(a.out, /preflight: FAIL/);
});

test("no secrets, no Render calls, no deploy host in scripts", () => {
  const files = [
    ...SCRIPTS.map((s) => join(DIR, s)), join(DIR, "lib.sh"),
    join(ROOT, "deploy/ops/glitchtip-compose.yml"),
    join(ROOT, "deploy/ops/.env.example"),
  ];
  for (const f of files) {
    const t = readFileSync(f, "utf8");
    assert.doesNotMatch(t, /render\.com|onrender/i, f);
    assert.doesNotMatch(t, /-----BEGIN/, f);
    assert.doesNotMatch(t, /\b[A-Za-z0-9+/]{40,}={0,2}/, f);
    assert.doesNotMatch(t, /sntry[sc]_|glpat-|AKIA[0-9A-Z]{12}/, f);
    assert.doesNotMatch(t, /https?:\/\/[0-9a-f]{16,}@/, f);
    assert.doesNotMatch(t, /(PASSWORD|SECRET_KEY|TOKEN)=(?!CHANGE_ME|\$|$)\S+/m,
      f);
  }
});
