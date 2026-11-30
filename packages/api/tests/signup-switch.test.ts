import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ApiErrorBody } from "@payroll/contract";
import { loadConfig, signupEnabledFrom } from "../src/config";
import type { Db } from "../src/db/db";
import { call, makeApp, PASSWORD } from "./helpers/test-app";

const KEY = Buffer.alloc(32, 7).toString("base64");
const BASE = { DATABASE_URL: "postgres://runtime@h/db",
  PAYROLL_MASTER_KEY: KEY, RECEIPTS_DIR: "/r" };

const body = { companyName: "Acme", email: "owner@example.com",
  password: PASSWORD, displayName: "Owner" };

async function companyCount(db: Db): Promise<number> {
  return (await db.query("SELECT 1 FROM companies")).length;
}

describe("the signup switch", () => {
  it("is closed unless the environment opens it", () => {
    expect(signupEnabledFrom({})).toBe(false);
    expect(signupEnabledFrom({ NODE_ENV: "production" })).toBe(false);
    expect(signupEnabledFrom({ NODE_ENV: "development" })).toBe(true);
    expect(signupEnabledFrom({ NODE_ENV: "test" })).toBe(true);
    expect(signupEnabledFrom({ SIGNUP_ENABLED: "1" })).toBe(true);
    expect(signupEnabledFrom({ SIGNUP_ENABLED: "true" })).toBe(true);
    expect(signupEnabledFrom({ NODE_ENV: "development",
      SIGNUP_ENABLED: "0" })).toBe(false);
    expect(() => signupEnabledFrom({ SIGNUP_ENABLED: "yes" }))
      .toThrow("SIGNUP_ENABLED");
    expect(loadConfig(BASE).signupEnabled).toBe(false);
    expect(loadConfig({ ...BASE, NODE_ENV: "production",
      SIGNUP_ENABLED: "1" }).signupEnabled).toBe(true);
  });

  it("answers 404 with no reason and creates nothing when closed",
    async () => {
      const ctx = await makeApp({ signupEnabled: false });
      const r = await call(ctx.app, null, null, "POST", "/v1/signup", body);
      expect(r.status, r.text).toBe(404);
      expect(ApiErrorBody.parse(r.body).error.code).toBe("NOT_FOUND");
      expect(await companyCount(ctx.deps.db)).toBe(0);
    });

  it("creates a company when open (the test default)", async () => {
    const ctx = await makeApp();
    const r = await call(ctx.app, null, null, "POST", "/v1/signup", body);
    expect(r.status, r.text).toBe(201);
    expect(await companyCount(ctx.deps.db)).toBe(1);
  });

  it("is closed when the deps carry no value (fail closed)", async () => {
    const ctx = await makeApp();
    delete (ctx.deps as { signupEnabled?: boolean }).signupEnabled;
    const r = await call(ctx.app, null, null, "POST", "/v1/signup", body);
    expect(r.status, r.text).toBe(404);
  });

  it("both server entries serve through the one path that passes it", () => {
    // A missing line would leave signup closed even where it is set
    // (the smoke stack): the shared serve path carries it and each
    // entry must go through that path.
    const read = (f: string) =>
      readFileSync(new URL(f, import.meta.url), "utf8");
    expect(read("../src/start-server.ts"))
      .toContain("signupEnabled: cfg.signupEnabled");
    for (const entry of ["../src/main.ts", "../../../deploy/serve.ts"]) {
      expect(read(entry), entry).toMatch(/startServer|runServer/);
    }
  });
});
