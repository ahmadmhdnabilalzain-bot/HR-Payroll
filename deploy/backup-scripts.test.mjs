import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// Argument handling and refusals of backup.sh and restore-test.sh. No
// database is needed: every case stops before a connection is made.
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = dirname(HERE);
const BACKUP = join(HERE, "backup.sh");
const RESTORE = join(HERE, "restore-test.sh");
const URL_OK = "postgres://payroll_backup:Abcdef0123456789abcdefgh@" +
  "127.0.0.1:1/payroll";

function run(script, args, env = {}) {
  const r = spawnSync("bash", [script, ...args], { encoding: "utf8",
    env: { PATH: process.env.PATH, HOME: tmpdir(), ...env } });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
}

test("backup: no arguments is a usage error", () => {
  const r = run(BACKUP, []);
  assert.equal(r.code, 2);
  assert.match(r.out, /usage: deploy\/backup.sh/);
});

test("backup: unknown argument and bad --keep are refused", () => {
  assert.equal(run(BACKUP, ["--nope"]).code, 2);
  for (const keep of ["0", "x", "-1"]) {
    const r = run(BACKUP, ["--dest", tmpdir(), "--keep", keep],
      { VERIFY_DATABASE_URL: URL_OK });
    assert.equal(r.code, 2, keep);
  }
});

test("backup: refuses a destination inside the repository", () => {
  for (const dest of [REPO, join(REPO, "deploy"),
    join(REPO, "not-yet", "created"), `${REPO}/deploy/../backups`]) {
    const r = run(BACKUP, ["--dest", dest],
      { VERIFY_DATABASE_URL: URL_OK });
    assert.equal(r.code, 2, dest);
    assert.match(r.out, /inside the repository/);
  }
});

test("backup: refuses without VERIFY_DATABASE_URL or another role", () => {
  const dest = mkdtempSync(join(tmpdir(), "bk-"));
  try {
    const none = run(BACKUP, ["--dest", dest]);
    assert.equal(none.code, 2);
    assert.match(none.out, /VERIFY_DATABASE_URL is required/);
    const owner = run(BACKUP, ["--dest", dest], { VERIFY_DATABASE_URL:
      "postgres://payroll_owner:Abcdef0123456789abcdefgh@h/payroll" });
    assert.equal(owner.code, 2);
    assert.match(owner.out, /payroll_backup role/);
  } finally {
    rmSync(dest, { recursive: true, force: true });
  }
});

test("restore-test: needs exactly one of --dir and --dump", () => {
  assert.equal(run(RESTORE, []).code, 2);
  assert.equal(run(RESTORE, ["--dir", "a", "--dump", "b"]).code, 2);
  assert.equal(run(RESTORE, ["--wat"]).code, 2);
});

test("restore-test: bad dump, empty dir, missing env are setup errors", () => {
  const dir = mkdtempSync(join(tmpdir(), "rt-"));
  try {
    const empty = run(RESTORE, ["--dir", dir]);
    assert.equal(empty.code, 2);
    assert.match(empty.out, /no payroll-\*\.dump/);
    assert.equal(run(RESTORE, ["--dump", join(dir, "x.dump")]).code, 2);
    const dump = join(dir, "payroll-20260101T000000Z.dump");
    mkdirSync(dir, { recursive: true });
    writeFileSync(dump, "x");
    const noUrl = run(RESTORE, ["--dump", dump]);
    assert.equal(noUrl.code, 2);
    assert.match(noUrl.out, /VERIFY_DATABASE_URL is required/);
    const noPw = run(RESTORE, ["--dump", dump],
      { VERIFY_DATABASE_URL: URL_OK });
    assert.equal(noPw.code, 2);
    assert.match(noPw.out, /POSTGRES_PASSWORD is required/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("restore-test: a dump that does not match its .sha256 fails", () => {
  const dir = mkdtempSync(join(tmpdir(), "rt-"));
  const dump = join(dir, "payroll-20260101T000000Z.dump");
  try {
    writeFileSync(dump, "not a real dump");
    writeFileSync(`${dump}.sha256`, `${"0".repeat(64)}  x\n`);
    const r = run(RESTORE, ["--dump", dump], { VERIFY_DATABASE_URL: URL_OK,
      POSTGRES_PASSWORD: "unused" });
    // Needs psql and pg_restore on the PATH to reach the check; without
    // them it is a setup error, with them the mismatch is a failure.
    assert.ok(r.code === 1 || r.code === 2, r.out);
    if (r.code === 1) assert.match(r.out, /does not match its \.sha256/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
