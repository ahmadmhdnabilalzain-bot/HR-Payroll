import { randomBytes } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { closeServerMonitor } from "@payroll/monitor/node";
import { loadStartConfig } from "../src/config";
import { runServer, type RunningServer } from "../src/start-server";
import { createTestDb } from "./helpers/test-db";

/**
 * The single serve path (main.ts and deploy/serve.ts both call it):
 * health routes answer, the database is asked, and stop() is clean.
 */
let running: RunningServer | null = null;
afterEach(async () => {
  await running?.stop();
  running = null;
  await closeServerMonitor();
});

describe("runServer", () => {
  it("answers /healthz and /readyz and stops cleanly", async () => {
    const env = { DATABASE_URL: "postgres://r@h/db", RECEIPTS_DIR: "/tmp",
      PAYROLL_MASTER_KEY: randomBytes(32).toString("base64"),
      PORT: "8787", BUILD_SHA: "0123456789abcdef0123456789abcdef01234567" };
    const cfg = { ...loadStartConfig(env), port: 0 };
    running = runServer(await createTestDb(), cfg,
      { signals: false, env });
    const base = `http://127.0.0.1:${running.port}`;
    expect(running.port).toBeGreaterThan(0);
    const live = await fetch(`${base}/healthz`);
    expect(live.status).toBe(200);
    expect(await live.json()).toEqual({ status: "ok",
      build: env.BUILD_SHA });
    const ready = await fetch(`${base}/readyz`);
    expect(ready.status).toBe(200);
    expect((await ready.json() as { status: string }).status).toBe("ok");
    await running.stop();
    await expect(fetch(`${base}/healthz`)).rejects.toThrow();
    running = null;
  });
});
