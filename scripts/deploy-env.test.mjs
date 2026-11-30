import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

/**
 * A variable the API reads but compose does not pass, or that the
 * example file does not mention, cannot be set by whoever deploys from
 * the supplied files. The names are read from the code that reads them.
 */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");

/**
 * Set by the image or by compose itself, not passed through.
 * MONITOR_RELEASE is not passed on purpose: the API takes it from
 * BUILD_SHA, and an empty pass-through would replace that with unknown.
 */
const NOT_PASSED = new Set(["NODE_ENV", "VERIFY_DATABASE_URL",
  "MIGRATE_DATABASE_URL", "MONITOR_RELEASE"]);

function variablesRead() {
  const names = new Set();
  const sources = ["packages/api/src/config.ts",
    "packages/api/src/config-ops.ts", "packages/api/src/config-channels.ts",
    "packages/api/src/tenant/pack-apply.ts"];
  for (const f of sources) {
    const text = read(f);
    for (const m of text.matchAll(/\benv\.([A-Z][A-Z0-9_]{2,})/g)) {
      names.add(m[1]);
    }
    const call = /(?:whole|httpsUrl)\(env,\s*"([A-Z0-9_]+)"/g;
    for (const m of text.matchAll(call)) names.add(m[1]);
  }
  // The provider groups list their names as strings.
  const groups = read("packages/api/src/config-channels.ts");
  const block = groups.slice(groups.indexOf("const GROUPS"),
    groups.indexOf("} as const;"));
  for (const m of block.matchAll(/"([A-Z][A-Z0-9_]+)"/g)) names.add(m[1]);
  // The error reporter's server names.
  const mon = read("packages/monitor/src/config.ts");
  const server = mon.slice(mon.indexOf("SERVER_ENV"), mon.indexOf("VITE_"));
  for (const m of server.matchAll(/"(MONITOR_[A-Z_]+)"/g)) names.add(m[1]);
  return [...names].filter((n) => n !== "UTC");
}

test("the scan finds the variables it should", () => {
  const found = variablesRead();
  for (const n of ["DATABASE_URL", "MONITOR_DSN", "WHATSAPP_ACCESS_TOKEN",
    "JOBS_LIST_DATABASE_URL", "CHROME_PATH", "JOBS_INTERVAL_MINUTES",
    "MFA_RECENT_MINUTES", "PUBLIC_API_BASE_URL", "POSTMARK_SERVER_TOKEN",
    "PACK_SIGNING_KEYS", "ENTRA_CLIENT_ID"]) {
    assert.ok(found.includes(n), `scan broke: ${n} not found`);
  }
});

test("compose passes every variable the API reads", () => {
  const compose = read("deploy/docker-compose.yml");
  for (const n of variablesRead()) {
    if (NOT_PASSED.has(n)) continue;
    assert.match(compose, new RegExp(`^\\s+${n}:`, "m"),
      `docker-compose.yml does not pass ${n}`);
  }
});

test("deploy/.env.example documents every variable the API reads", () => {
  const example = read("deploy/.env.example");
  for (const n of variablesRead().filter((v) => v !== "MONITOR_RELEASE")) {
    assert.ok(example.includes(n), `.env.example does not mention ${n}`);
  }
});

test("the example file holds no value that looks like a secret", () => {
  const live = read("deploy/.env.example").split("\n")
    .filter((l) => /^[A-Z_]+=/.test(l));
  for (const l of live) {
    const value = l.split("=")[1] ?? "";
    assert.ok(value === "" || /^(CHANGE_ME|\d+)/.test(value), l);
  }
});

test("docker compose accepts the file (when compose is installed)", (t) => {
  const env = { PATH: process.env.PATH, POSTGRES_PASSWORD: "x",
    PAYROLL_OWNER_PASSWORD: "x", PAYROLL_RUNTIME_PASSWORD: "x",
    PAYROLL_BACKUP_PASSWORD: "x", PAYROLL_MASTER_KEY: "x" };
  const r = spawnSync("docker", ["compose", "-f",
    join(ROOT, "deploy/docker-compose.yml"), "config", "--quiet"],
  { encoding: "utf8", env });
  if (r.error !== undefined) return t.skip("docker is not installed");
  assert.equal(r.status, 0, r.stderr);
});
