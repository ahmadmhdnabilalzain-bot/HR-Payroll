import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { loadConfig, loadStartConfig } from "../src/config";

/** Deployment gap: a clear refusal when the environment is wrong. */
const KEY = randomBytes(32).toString("base64");
const PROD = { NODE_ENV: "production", DATABASE_URL: "postgres://r@h/db",
  PAYROLL_MASTER_KEY: KEY, RECEIPTS_DIR: "/r", TRUST_PROXY_HOPS: "1" };

function refusal(load: typeof loadConfig, env: Record<string, string>)
  : string {
  try {
    load(env);
  } catch (e) {
    return (e as Error).message;
  }
  throw new Error("the loader did not refuse");
}

describe("the loaders refuse a bad environment", () => {
  it("list every missing variable at once, by name", () => {
    for (const load of [loadConfig, loadStartConfig]) {
      const m = refusal(load, {});
      expect(m).toMatch(/^Refusing to start: 3 problem\(s\)/);
      for (const name of ["PAYROLL_MASTER_KEY", "DATABASE_URL",
        "RECEIPTS_DIR"]) {
        expect(m).toContain(name);
      }
    }
  });

  it("production adds the proxy count to the list", () => {
    const m = refusal(loadStartConfig, { NODE_ENV: "production" });
    expect(m).toMatch(/^Refusing to start: 4 problem\(s\)/);
    expect(m).toContain("TRUST_PROXY_HOPS is required in production");
  });

  it("a complete production environment loads", () => {
    const c = loadStartConfig(PROD);
    expect(c.trustProxyHops).toBe(1);
    expect(c.signupEnabled).toBe(false);
  });

  it("production needs the proxy count as a decision, not a default",
    () => {
      const { TRUST_PROXY_HOPS: _t, ...rest } = PROD;
      expect(refusal(loadStartConfig, rest))
        .toContain("TRUST_PROXY_HOPS is required");
      expect(refusal(loadStartConfig, { ...rest, TRUST_PROXY_HOPS: "" }))
        .toContain("TRUST_PROXY_HOPS is required");
      expect(loadStartConfig({ ...rest, TRUST_PROXY_HOPS: "0" })
        .trustProxyHops).toBe(0);
    });

  it("outside production the defaults stay, in both loaders", () => {
    const { NODE_ENV: _n, TRUST_PROXY_HOPS: _t, ...rest } = PROD;
    for (const load of [loadConfig, loadStartConfig]) {
      expect(load(rest).trustProxyHops).toBe(0);
      expect(load({ ...rest, NODE_ENV: "development" }).trustProxyHops)
        .toBe(0);
    }
    // loadConfig alone never added production rules.
    expect(loadConfig({ ...rest, NODE_ENV: "production" }).trustProxyHops)
      .toBe(0);
  });

  it("production refuses a key of repeated bytes", () => {
    const weak = Buffer.alloc(32, 7).toString("base64");
    expect(refusal(loadStartConfig, { ...PROD, PAYROLL_MASTER_KEY: weak }))
      .toContain("not random");
    const { NODE_ENV: _n, ...dev } = PROD;
    expect(loadStartConfig({ ...dev, PAYROLL_MASTER_KEY: weak }).masterKey)
      .toHaveLength(32);
  });

  it("never prints a value", () => {
    const secret = "postgres://user:hunter2hunter2@h/db";
    const m = refusal(loadStartConfig, { DATABASE_URL: secret,
      PAYROLL_MASTER_KEY: "bad!", PORT: "99999" });
    expect(m).not.toContain("hunter2");
    expect(m).not.toContain("bad!");
    expect(m).toContain("PORT must be a whole number");
  });
});

describe("production refuses unsafe database and path settings", () => {
  const without = (k: string) => {
    const rest: Record<string, string> = { ...PROD };
    delete rest[k];
    return rest;
  };
  it("a superuser-style runtime login is refused", () => {
    for (const user of ["postgres", "root", "admin", "rdsadmin"]) {
      expect(refusal(loadStartConfig, { ...PROD,
        DATABASE_URL: `postgres://${user}:p@h/db` }))
        .toContain("DATABASE_URL uses a superuser-style account name");
    }
    const dev = without("NODE_ENV");
    expect(loadStartConfig({ ...dev,
      DATABASE_URL: "postgres://postgres:p@h/db" }).databaseUrl)
      .toContain("postgres");
  });

  it("the runtime and the migration login must differ", () => {
    const same = { ...PROD, DATABASE_URL: "postgres://app:p@h/db",
      MIGRATE_DATABASE_URL: "postgres://app:q@h/db" };
    expect(refusal(loadStartConfig, same)).toContain("the same user");
    expect(loadStartConfig({ ...same,
      MIGRATE_DATABASE_URL: "postgres://owner:q@h/db" }).migrateUrl)
      .toContain("owner");
  });

  it("a relative receipts directory is refused", () => {
    expect(refusal(loadStartConfig, { ...PROD, RECEIPTS_DIR: "r" }))
      .toContain("RECEIPTS_DIR must be an absolute path");
  });

  it("the refusal never prints a password", () => {
    const m = refusal(loadStartConfig, { ...PROD,
      DATABASE_URL: "postgres://postgres:hunter2hunter2@h/db" });
    expect(m).not.toContain("hunter2");
  });
});
