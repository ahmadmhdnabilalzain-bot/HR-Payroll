import { describe, expect, it } from "vitest";
import { buildChannelPorts } from "../src/channels/wire";
import { loadConfig } from "../src/config";
import { letterRenderer } from "../src/pdf/setup";
import { buildMeetingPorts } from "../src/meetings/adapters/wire";
import type { HttpClient } from "../src/channels/ports";

const KEY = Buffer.alloc(32, 7).toString("base64");
const BASE_ENV = { DATABASE_URL: "postgres://runtime@h/db",
  PAYROLL_MASTER_KEY: KEY, RECEIPTS_DIR: "/r" };

describe("loadConfig", () => {
  it("refuses a missing or short master key", () => {
    expect(() => loadConfig({})).toThrow(
      "PAYROLL_MASTER_KEY must be 32 bytes base64");
    expect(() => loadConfig({ DATABASE_URL: "postgres://x",
      PAYROLL_MASTER_KEY: Buffer.alloc(16).toString("base64") }))
      .toThrow("PAYROLL_MASTER_KEY must be 32 bytes base64");
    expect(() => loadConfig({ DATABASE_URL: "postgres://x",
      PAYROLL_MASTER_KEY: "not base64 at all!!" }))
      .toThrow("PAYROLL_MASTER_KEY must be 32 bytes base64");
  });
  it("needs a database URL", () => {
    expect(() => loadConfig({ PAYROLL_MASTER_KEY: KEY }))
      .toThrow("DATABASE_URL is required");
  });
  it("defaults the port and the migration URL", () => {
    const c = loadConfig({ DATABASE_URL: "postgres://runtime@h/db",
      PAYROLL_MASTER_KEY: KEY, RECEIPTS_DIR: "/var/lib/payroll/receipts" });
    expect(c.port).toBe(8787);
    expect(c.migrateUrl).toBe("postgres://runtime@h/db");
    expect(c.masterKey.length).toBe(32);
  });
  it("reads MIGRATE_DATABASE_URL and PORT", () => {
    const c = loadConfig({ DATABASE_URL: "postgres://runtime@h/db",
      MIGRATE_DATABASE_URL: "postgres://owner@h/db",
      PAYROLL_MASTER_KEY: KEY, PORT: "9000", RECEIPTS_DIR: "/r" });
    expect(c.migrateUrl).toBe("postgres://owner@h/db");
    expect(c.port).toBe(9000);
    expect(c.receiptsDir).toBe("/r");
  });
  it("channel groups: none set means every provider not configured",
    () => {
      const c = loadConfig(BASE_ENV);
      expect(c.channels.email).toBeNull();
      expect(c.channels.whatsapp).toBeNull();
      expect(c.channels.inbound).toBeNull();
      expect(c.channels.google).toBeNull();
      expect(c.channels.microsoft).toBeNull();
      const ports = buildChannelPorts(c);
      expect(ports.email.configured).toBe(false);
      expect(ports.whatsapp.configured).toBe(false);
      expect(ports.inboundEmail.configured).toBe(false);
      expect(ports.oidc.configured("google")).toBe(false);
      expect(ports.oidc.configured("microsoft")).toBe(false);
    });
  it("a partial channel group names the missing variables", () => {
    expect(() => loadConfig({ ...BASE_ENV, POSTMARK_SERVER_TOKEN: "t" }))
      .toThrow(/EMAIL settings are incomplete: .*EMAIL_FROM/);
    expect(() => loadConfig({ ...BASE_ENV, WHATSAPP_APP_SECRET: "s" }))
      .toThrow(/WHATSAPP_PHONE_NUMBER_ID/);
  });
  it("M9: our own provider secrets have a minimum length", () => {
    const wa = { WHATSAPP_PHONE_NUMBER_ID: "1", WHATSAPP_ACCESS_TOKEN: "t",
      WHATSAPP_GRAPH_VERSION: "v21.0",
      WHATSAPP_APP_SECRET: "a".repeat(24),
      WHATSAPP_VERIFY_TOKEN: "b".repeat(24) };
    expect(loadConfig({ ...BASE_ENV, ...wa }).channels.whatsapp)
      .not.toBeNull();
    expect(() => loadConfig({ ...BASE_ENV, ...wa,
      WHATSAPP_APP_SECRET: "short" })).toThrow(/at least 24/);
    expect(() => loadConfig({ ...BASE_ENV, INBOUND_EMAIL_DOMAIN: "in.x",
      INBOUND_EMAIL_BASIC_AUTH: "hook-only-no-password-here-x" }))
      .toThrow(/user:password/);
  });
  it("public base URLs must be https", () => {
    expect(() => loadConfig({ ...BASE_ENV,
      PUBLIC_API_BASE_URL: "http://x" }))
      .toThrow("PUBLIC_API_BASE_URL must be an https URL");
    expect(() => loadConfig({ ...BASE_ENV,
      PUBLIC_APP_BASE_URL: "ftp://x" }))
      .toThrow("PUBLIC_APP_BASE_URL must be an https URL");
    const c = loadConfig({ ...BASE_ENV,
      PUBLIC_API_BASE_URL: "https://api.example.com/" });
    expect(c.publicApiBaseUrl).toBe("https://api.example.com");
  });
  it("needs a receipts directory", () => {
    expect(() => loadConfig({ DATABASE_URL: "postgres://runtime@h/db",
      PAYROLL_MASTER_KEY: KEY })).toThrow("RECEIPTS_DIR is required");
  });
  it("reads the Chrome settings for letters", () => {
    const base = { DATABASE_URL: "postgres://runtime@h/db",
      PAYROLL_MASTER_KEY: KEY, RECEIPTS_DIR: "/r" };
    expect(loadConfig({ ...base, CHROME_PATH: "/x" }).chromePath).toBe("/x");
    expect(loadConfig(base).chromePath).toBeNull();
    expect(loadConfig({ ...base, CHROME_PATH: "" }).chromePath).toBeNull();
    expect(loadConfig({ ...base, CHROME_NO_SANDBOX: "1" }).chromeNoSandbox)
      .toBe(true);
    expect(loadConfig(base).chromeNoSandbox).toBe(false);
  });
  it("warns at start when Chrome's sandbox is off", async () => {
    const base = { DATABASE_URL: "postgres://runtime@h/db",
      PAYROLL_MASTER_KEY: KEY, RECEIPTS_DIR: "/r", CHROME_PATH: "/x" };
    const logs: Record<string, unknown>[] = [];
    const off = letterRenderer(loadConfig({ ...base,
      CHROME_NO_SANDBOX: "1" }), (l) => logs.push(l));
    expect(logs).toEqual([{ level: "warn", event: "chrome.sandbox.off" }]);
    const on = letterRenderer(loadConfig(base), (l) => logs.push(l));
    expect(logs.length).toBe(1);
    await off.close();
    await on.close();
  });
});

describe("meeting wiring (Plan 14)", () => {
  const http: HttpClient = { send: async () => ({ status: 200,
    headers: {}, body: "" }) };
  const wire = (env: Record<string, string>) => buildMeetingPorts(
    loadConfig({ ...BASE_ENV, ...env }).meetings,
    { http, now: () => new Date(0) });
  const LIVEKIT = { LIVEKIT_URL: "https://media.example.test",
    LIVEKIT_API_KEY: "key", LIVEKIT_API_SECRET: "s".repeat(32),
    LIVEKIT_EGRESS_DIR: "/var/lib/egress" };

  it("no meeting variables: gate closed, every provider off", () => {
    const p = wire({});
    expect(p.launch).toEqual({ open: false, reference: null });
    expect(p.media.configured).toBe(false);
    expect(p.media.recordingSupported).toBe(false);
    expect(p.transcriber.configured).toBe(false);
    expect(p.language.configured).toBe(false);
  });
  it("the clearance reference alone opens the gate", () => {
    const p = wire({ MEETINGS_TDRA_CLEARANCE_REF: "ref-1" });
    expect(p.launch).toEqual({ open: true, reference: "ref-1" });
    expect(p.media.configured).toBe(false);
  });
  it("a partial LiveKit group names the missing variables", () => {
    expect(() => wire({ LIVEKIT_URL: "https://media.example.test" }))
      .toThrow(/LIVEKIT settings are incomplete: .*LIVEKIT_API_SECRET/);
  });
  it("a full group with an open checklist stops start-up", () => {
    expect(() => wire(LIVEKIT))
      .toThrow("livekit-self-hosted processor checklist is not done");
    expect(() => wire({ WHISPER_URL: "https://asr.example.test" }))
      .toThrow("whisper-self-hosted processor checklist is not done");
  });
});
