import { buildDemoCompany, DEFAULT_SEED } from "@payroll/demo-data";
import { createApp } from "../../app";
import type { Db } from "../../db/db";
import type { BlobStore } from "../../storage/blob";
import { demoClient } from "./client";
import {
  LOGIN_NAMES,
  type DemoLogin,
  type SeedCtx,
  type SeedStep,
} from "./context";
import { seedDeps } from "./deps";
import { signIn } from "./steps/accounts";
import { SEED_STEPS } from "./steps";

export interface SeedResult {
  companyId: string;
  logins: DemoLogin[];
  counts: Record<string, number>;
  skipped: string[];
  calls: number;
  steps: string[];
}

export interface SeedOpts {
  db: Db;
  kek: Uint8Array;
  blobs: BlobStore;
  seed?: number;
  /** Default: every step; tests may pass a prefix of SEED_STEPS. */
  steps?: readonly SeedStep[];
}

async function logoutAll(ctx: SeedCtx): Promise<void> {
  for (const n of LOGIN_NAMES) {
    const t = ctx.tokens[n];
    if (t !== undefined) await ctx.api.call("logout", t, null);
  }
  ctx.tokens = {};
}

/** Sessions expire as the seed clock jumps: sign everyone in again. */
async function freshSessions(ctx: SeedCtx): Promise<void> {
  for (const n of LOGIN_NAMES) {
    if (ctx.logins[n] !== undefined) await signIn(ctx, n);
  }
}

/**
 * Loads the demo company through the real API (in process): every row
 * passes the same validation, sealing, audit and RLS as production.
 * The clock, ids and randomness are seeded, so two runs match.
 */
export async function runDemoSeed(o: SeedOpts): Promise<SeedResult> {
  const seed = o.seed ?? DEFAULT_SEED;
  const { deps, clock } = seedDeps(o.db, o.kek, o.blobs, seed);
  const app = createApp(deps);
  const ctx: SeedCtx = { api: demoClient(app, clock), clock, deps,
    demo: buildDemoCompany(seed), company: "", tokens: {}, logins: {},
    ids: new Map(), counts: {}, skipped: [] };
  const steps = o.steps ?? SEED_STEPS;
  for (const step of steps) {
    if (clock.now.toISOString() < step.at) {
      clock.set(step.at);
      await freshSessions(ctx);
    }
    try {
      await step.run(ctx);
    } catch (e) {
      throw new Error(`demo seed step ${step.name}: ${(e as Error).message}`);
    }
  }
  await logoutAll(ctx);
  return { companyId: ctx.company, logins: LOGIN_NAMES.flatMap((n) =>
    ctx.logins[n] === undefined ? [] : [ctx.logins[n]!]),
  counts: ctx.counts, skipped: ctx.skipped, calls: ctx.api.calls,
  steps: steps.map((s) => s.name) };
}
