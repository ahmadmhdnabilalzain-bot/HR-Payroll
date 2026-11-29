import { execFileSync } from "node:child_process";
import { chownSync, existsSync, lstatSync, mkdtempSync, readdirSync,
  readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * Vitest global setup: when no DATABASE_URL is given and a PostgreSQL
 * server binary is installed, start a throwaway cluster (temp data
 * dir, free port, trust auth on 127.0.0.1) so the real-PostgreSQL
 * suite runs inside `pnpm check`. As root it runs the server as the
 * `postgres` user (initdb refuses root). Anything missing: print one
 * line and skip; never fail. Set PAYROLL_TEST_PG=0 to turn it off.
 */

/** This runner's uid, or the postgres user's uid when run as root. */
function ownedByUs(uid: number): boolean {
  const me = process.getuid?.();
  if (me === undefined || uid === me) return true;
  if (me !== 0) return false;
  try {
    return uid === Number(execFileSync("id", ["-u", "postgres"]).toString());
  } catch {
    return false;
  }
}

function binDir(): string | null {
  const root = "/usr/lib/postgresql";
  if (!existsSync(root)) return null;
  const versions = readdirSync(root).sort((a, b) => Number(b) - Number(a));
  for (const v of versions) {
    const dir = join(root, v, "bin");
    if (existsSync(join(dir, "initdb"))) return dir;
  }
  return null;
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.once("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const a = srv.address();
      srv.close(() => resolve(typeof a === "object" && a ? a.port : 0));
    });
  });
}

const STALE_MS = 30 * 60_000;

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === "EPERM";
  }
}

/**
 * A run killed by the out-of-memory killer cannot stop its cluster.
 * Before starting a new one, stop and remove every payroll-pg-*
 * cluster older than 30 minutes whose owning test process (the pid in
 * `owner.pid`, absent for clusters from before this file wrote one) is
 * gone. A live owner is never touched.
 */
function sweepStale(
  run: (cmd: string, args: string[]) => Buffer, bin: string): void {
  for (const name of readdirSync(tmpdir())) {
    if (!name.startsWith("payroll-pg-")) continue;
    const dir = join(tmpdir(), name);
    try {
      // Only a real directory owned by this runner or by the postgres
      // user it hands clusters to; never a link or another user's.
      const st = lstatSync(dir);
      if (!st.isDirectory() || st.isSymbolicLink()) continue;
      if (!ownedByUs(st.uid)) continue;
      if (Date.now() - statSync(dir).mtimeMs < STALE_MS) continue;
      const ownerFile = join(dir, "owner.pid");
      const owner = existsSync(ownerFile)
        ? Number(readFileSync(ownerFile, "utf8")) : 0;
      if (owner > 0 && alive(owner)) continue;
      try {
        run(join(bin, "pg_ctl"),
          ["-D", join(dir, "data"), "-m", "immediate", "stop"]);
      } catch {
        // Already down, or not ours to stop: remove the directory.
      }
      rmSync(dir, { recursive: true, force: true });
    } catch {
      // Another run is sweeping the same directory; leave it.
    }
  }
}

function runner(asRoot: boolean) {
  return (cmd: string, args: string[]) => execFileSync(
    asRoot ? "runuser" : cmd,
    asRoot ? ["-u", "postgres", "--", cmd, ...args] : args,
    { stdio: "pipe", timeout: 60_000 });
}

export default async function setup(): Promise<(() => void) | void> {
  if (process.env.DATABASE_URL || process.env.PAYROLL_TEST_PG === "0") {
    return;
  }
  const bin = binDir();
  if (bin === null) {
    console.log("real PostgreSQL tests skipped: no server binary found");
    return;
  }
  const asRoot = process.getuid?.() === 0;
  const run = runner(asRoot);
  sweepStale(run, bin);
  const dir = mkdtempSync(join(tmpdir(), "payroll-pg-"));
  writeFileSync(join(dir, "owner.pid"), String(process.pid));
  const data = join(dir, "data");
  try {
    if (asRoot) {
      const uid = Number(execFileSync("id", ["-u", "postgres"]).toString());
      const gid = Number(execFileSync("id", ["-g", "postgres"]).toString());
      chownSync(dir, uid, gid);
    }
    const port = await freePort();
    run(join(bin, "initdb"), ["-D", data, "-A", "trust", "-U", "postgres",
      "--no-sync"]);
    run(join(bin, "pg_ctl"), ["-D", data, "-w", "-l", join(dir, "log"),
      "-o", `-p ${port} -k ${dir} -c listen_addresses=127.0.0.1 ` +
        "-c fsync=off -c max_connections=100 -c shared_buffers=16MB " +
        "-c max_wal_size=64MB", "start"]);
    process.env.DATABASE_URL = `postgres://postgres@127.0.0.1:${port}/postgres`;
  } catch (e) {
    console.log(`real PostgreSQL tests skipped: ${(e as Error).message
      .split("\n")[0]}`);
    rmSync(dir, { recursive: true, force: true });
    return;
  }
  return () => {
    try {
      run(join(bin, "pg_ctl"), ["-D", data, "-m", "fast", "stop"]);
    } catch {
      run(join(bin, "pg_ctl"), ["-D", data, "-m", "immediate", "stop"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
}
