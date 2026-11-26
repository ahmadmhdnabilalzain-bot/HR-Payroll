import type { Config } from "../config";
import type { Db } from "../db/db";
import { openPg } from "../db/pg";
import { assertRuntimeRole } from "../db/role-check";
import { fsBlobStore } from "../storage/fs-blob";
import { requireDemoMode } from "./mode";
import { demoDbState, wipeDemoDb } from "./reset";
import { runDemoSeed, type SeedResult } from "./seed/run";

type Env = Record<string, string | undefined>;
type Log = (line: Record<string, unknown>) => void;

/** One line per login: e-mail, role and the published TOTP secret. */
function report(r: SeedResult, log: Log): void {
  log({ event: "demo-seeded", companyId: r.companyId, calls: r.calls,
    counts: r.counts, skipped: r.skipped });
  for (const l of r.logins) {
    log({ event: "demo-login", email: l.email, role: l.role,
      totpSecret: l.totpSecret });
  }
}

async function seedInto(cfg: Config, log: Log): Promise<void> {
  const db = await openPg(cfg.databaseUrl, { runtime: true });
  try {
    await assertRuntimeRole(db);
    report(await runDemoSeed({ db, kek: cfg.masterKey,
      blobs: fsBlobStore(cfg.receiptsDir) }), log);
  } finally {
    await db.close();
  }
}

async function withOwner<T>(cfg: Config, fn: (owner: Db) => Promise<T>)
  : Promise<T> {
  const owner = await openPg(cfg.migrateUrl, { max: 1 });
  try {
    return await fn(owner);
  } finally {
    await owner.close();
  }
}

/** `demo-seed`: an empty, migrated database only. */
export async function demoSeedCommand(cfg: Config, env: Env, log: Log)
  : Promise<void> {
  requireDemoMode(env, "demo-seed");
  const state = await withOwner(cfg, demoDbState);
  if (state !== "empty") {
    throw new Error(state === "demo" ? "demo-seed: already seeded; run " +
      "demo-reset to restore it" : "demo-seed refused: the database " +
      "is not empty");
  }
  await seedInto(cfg, log);
}

/**
 * `demo-reset`: wipe (demo or empty databases only) and seed again.
 * The wipe is one transaction; if the seed then fails the database is
 * left empty and a second demo-reset finishes the job.
 */
export async function demoResetCommand(cfg: Config, env: Env, log: Log)
  : Promise<void> {
  requireDemoMode(env, "demo-reset");
  const tables = await withOwner(cfg, wipeDemoDb);
  log({ event: "demo-wiped", tables });
  await seedInto(cfg, log);
}
