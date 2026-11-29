import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config";

/** Deployment gap: a clear refusal when the environment is wrong. */
const KEY = randomBytes(32).toString("base64");
const PROD = { NODE_ENV: "production", DATABASE_URL: "postgres://r@h/db",
  PAYROLL_MASTER_KEY: KEY, RECEIPTS_DIR: "/r", TRUST_PROXY_HOPS: "1" };

function refusal(env: Record<string, string>): string {
  try {
    loadConfig(env);
  } catch (e) {
    return (e as Error).message;
  }
  throw new Error("loadConfig did not refuse");
}

describe("loadConfig refuses a bad environment", () => {
  it("lists every missing variable at once, by name", () => {
    const m = refusal({ NODE_ENV: "production" });
    expect(m).toMatch(/^Refusing to start: 4 problem\(s\)/);
    for (const name of ["PAYROLL_MASTER_KEY", "DATABASE_URL",
      "RECEIPTS_DIR", "TRUST_PROXY_HOPS"]) {
      expect(m).toContain(name);
    }
  });

  it("a complete production environment loads", () => {
    const c = loadConfig(PROD);
    expect(c.trustProxyHops).toBe(1);
    expect(c.signupEnabled).toBe(false);
  });

  it("production needs the proxy count as a decision, not a default",
    () => {
      const { TRUST_PROXY_HOPS: _t, ...rest } = PROD;
      expect(refusal(rest)).toContain("TRUST_PROXY_HOPS is required");
      expect(refusal({ ...rest, TRUST_PROXY_HOPS: "" }))
        .toContain("TRUST_PROXY_HOPS is required");
      expect(loadConfig({ ...rest, TRUST_PROXY_HOPS: "0" })
        .trustProxyHops).toBe(0);
    });

  it("outside production the defaults stay", () => {
    const { NODE_ENV: _n, TRUST_PROXY_HOPS: _t, ...rest } = PROD;
    expect(loadConfig(rest).trustProxyHops).toBe(0);
    expect(loadConfig({ ...rest, NODE_ENV: "development" })
      .trustProxyHops).toBe(0);
  });

  it("production refuses a key of repeated bytes", () => {
    const weak = Buffer.alloc(32, 7).toString("base64");
    expect(refusal({ ...PROD, PAYROLL_MASTER_KEY: weak }))
      .toContain("not random");
    // The same key outside production is allowed (tests use one).
    const { NODE_ENV: _n, ...dev } = PROD;
    expect(loadConfig({ ...dev, PAYROLL_MASTER_KEY: weak }).masterKey)
      .toHaveLength(32);
  });

  it("never prints a value", () => {
    const secret = "postgres://user:hunter2hunter2@h/db";
    const m = refusal({ DATABASE_URL: secret, PAYROLL_MASTER_KEY: "bad!",
      PORT: "99999" });
    expect(m).not.toContain("hunter2");
    expect(m).not.toContain("bad!");
    expect(m).toContain("PORT must be a whole number");
  });
});
