import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { routeById } from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { HttpFailure } from "../src/channels/ports";
import { createApp } from "../src/app";
import { DEMO_BLOCKED, routeFor } from "../src/demo/guard";
import { assertDemoEnv, demoModeOf, requireDemoMode } from "../src/demo/mode";
import { demoChannelPorts } from "../src/demo/ports";
import { call, makeApp, PASSWORD } from "./helpers/test-app";

const SRC = join(import.meta.dirname, "..", "src");

function listTs(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return listTs(path);
    return e.name.endsWith(".ts") ? [path] : [];
  });
}

describe("DEMO_MODE settings", () => {
  it("is on only for DEMO_MODE=1", () => {
    expect(demoModeOf({ DEMO_MODE: "1" })).toBe(true);
    expect(demoModeOf({ DEMO_MODE: "true" })).toBe(false);
    expect(demoModeOf({})).toBe(false);
  });

  it("seed and reset refuse without DEMO_MODE=1", () => {
    expect(() => requireDemoMode({}, "demo-reset"))
      .toThrow(/needs DEMO_MODE=1/);
    expect(() => requireDemoMode({ DEMO_MODE: "1" }, "demo-reset"))
      .not.toThrow();
  });

  it("refuses any real channel provider settings", () => {
    expect(() => assertDemoEnv({ POSTMARK_SERVER_TOKEN: "t",
      EMAIL_FROM: "a@b.example" })).toThrow(/refuses real channel/);
    expect(() => assertDemoEnv({ GOOGLE_OIDC_CLIENT_ID: "x",
      GOOGLE_OIDC_CLIENT_SECRET: "y" })).toThrow(/google/);
    expect(() => assertDemoEnv({})).not.toThrow();
  });
});

describe("demo channels make no network call", () => {
  it("HTTP always fails with NETWORK and is recorded", async () => {
    const { ports, outbox } = demoChannelPorts();
    await expect(ports.http.send({ method: "POST",
      url: "https://hooks.example.com/x", headers: {}, timeoutMs: 1000 }))
      .rejects.toBeInstanceOf(HttpFailure);
    expect(outbox.refusedHttp).toEqual([{ method: "POST",
      url: "https://hooks.example.com/x" }]);
    expect(await ports.resolveHost("example.com")).toEqual([]);
    expect(await ports.resolveTxt("example.com")).toEqual([]);
    expect(ports.oidc.configured("google")).toBe(false);
  });

  it("email and WhatsApp land in the in-memory outbox", async () => {
    const { ports, outbox } = demoChannelPorts();
    const r = await ports.email.send({ to: "a@demo-company.test",
      subject: "s", text: "t", idempotencyKey: "k" });
    expect(r.status).toBe("sent");
    expect(outbox.email).toHaveLength(1);
  });

  it("no demo file imports a network module", () => {
    const NET = /from\s+["']node:(https?|net|tls|dns|dgram)(\/\w+)?["']/;
    for (const f of listTs(join(SRC, "demo"))) {
      const text = readFileSync(f, "utf8");
      expect(NET.test(text), relative(SRC, f)).toBe(false);
      expect(text.includes("fetch("), relative(SRC, f)).toBe(false);
    }
  });

  it("main.ts builds real adapters only outside demo mode", () => {
    const main = readFileSync(join(SRC, "main.ts"), "utf8");
    const uses = main.match(/buildChannelPorts\(/g) ?? [];
    expect(uses).toHaveLength(1);
    expect(main).toMatch(new RegExp("DEMO \\? demoChannelPorts\\(\\)" +
      "\\.ports : buildChannelPorts\\(cfg\\)"));
  });
});

describe("the demo guard", () => {
  it("knows every blocked route id and matches paths", () => {
    expect(routeFor("POST", "/v1/signup")?.id).toBe("signup");
    expect(routeFor("POST", "/v1/pay-runs/abc/void")?.id)
      .toBe("voidPayRun");
    expect(DEMO_BLOCKED.length).toBeGreaterThan(10);
    for (const id of DEMO_BLOCKED) {
      expect(() => routeById(id), id).not.toThrow();
    }
  });

  it("refuses sign-up and says demo on health", async () => {
    const ctx = await makeApp();
    const app = createApp({ ...ctx.deps, demoMode: true });
    const h = await call(app, null, null, "GET", "/v1/health");
    expect(h.body).toEqual({ status: "ok", demo: true });
    const s = await call(app, null, null, "POST", "/v1/signup", {
      companyName: "X LLC", email: "x@example.com", password: PASSWORD,
      displayName: "X" });
    expect(s.status).toBe(403);
    const plain = await call(ctx.app, null, null, "GET", "/v1/health");
    expect(plain.body).toEqual({ status: "ok" });
  });
});
