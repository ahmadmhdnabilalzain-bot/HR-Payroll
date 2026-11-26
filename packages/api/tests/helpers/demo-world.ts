import { buildDemoCompany, type DemoCompany } from "@payroll/demo-data";
import { base32Decode, totpCode } from "../../src/auth/totp";
import type { Db } from "../../src/db/db";
import {
  DEMO_PASSWORD,
  loginEmail,
  type LoginName,
} from "../../src/demo/seed/context";
import { runDemoSeed, type SeedResult } from "../../src/demo/seed/run";
import { memoryBlobStore, type BlobStore } from "../../src/storage/blob";
import { call, login, makeApp, TEST_KEK, type Res } from "./test-app";

/** After the seed: a test app on the same database and key. */
export const AFTER_SEED = "2026-11-03T06:00:00.000Z";

export interface DemoWorld {
  seed: SeedResult;
  demo: DemoCompany;
  app: Awaited<ReturnType<typeof makeApp>>;
  /** Signs a demo login in (with TOTP when it has MFA). */
  as(n: LoginName): Promise<string>;
  get(token: string, path: string): Promise<Res>;
}

export async function seedWorld(db: Db, blobs: BlobStore =
  memoryBlobStore()): Promise<DemoWorld> {
  const seed = await runDemoSeed({ db, kek: TEST_KEK, blobs });
  const app = await makeApp({ db, start: AFTER_SEED, blobs });
  const as = async (n: LoginName) => {
    const l = seed.logins.find((x) => x.name === n)!;
    app.clock.advance(31_000);
    const code = l.totpSecret === null ? undefined : totpCode(
      base32Decode(l.totpSecret), Math.floor(app.clock.now.getTime()
        / 1000));
    const r = await login(app.app, loginEmail(n), DEMO_PASSWORD, code);
    if (r.status !== 200) throw new Error(`login ${n}: ${r.text}`);
    return r.body.token as string;
  };
  return { seed, demo: buildDemoCompany(), app, as,
    get: (t, path) => call(app.app, t, seed.companyId, "GET", path) };
}
