import { describe, expect, it, vi, afterEach } from "vitest";
import { handleRequest } from "../../../workers/contact-sender/src/handler";
import type { Env, OutgoingEmail } from "../../../workers/contact-sender/src/types";

const TO = "inbox@example.test";
const NOW = new Date("2026-12-03T10:15:00.000Z");
const payload = {
  name: "Sara",
  email: "sara@example.ae",
  message: "Hello",
  subject: "demo",
  consent: true,
  lang: "en",
};

type Send = (message: OutgoingEmail) => Promise<{ messageId: string }>;

function makeEnv(send = vi.fn<Send>(async () => ({ messageId: "m1" }))) {
  return { env: { EMAIL: { send }, CONTACT_TO: TO } as Env, send };
}

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("https://contact-sender.internal/", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const run = (request: Request, env: Env) => handleRequest(request, env, () => NOW);

afterEach(() => vi.restoreAllMocks());

describe("contact sender", () => {
  it("sends one email to CONTACT_TO and answers ok", async () => {
    const { env, send } = makeEnv();
    const res = await run(post(payload), env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.lastCall?.[0]).toMatchObject({
      to: TO,
      replyTo: "sara@example.ae",
      subject: "Demo request: Sara",
    });
  });

  it("answers 405 for methods other than POST", async () => {
    const { env, send } = makeEnv();
    const res = await run(new Request("https://x.internal/", { method: "GET" }), env);
    expect(res.status).toBe(405);
    expect(send).not.toHaveBeenCalled();
  });

  it("answers 415 for a non-JSON body", async () => {
    const { env, send } = makeEnv();
    const req = new Request("https://x.internal/", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: "x",
    });
    expect((await run(req, env)).status).toBe(415);
    expect(send).not.toHaveBeenCalled();
  });

  it("answers 413 for a body over the cap", async () => {
    const { env, send } = makeEnv();
    const res = await run(post({ ...payload, message: "x".repeat(20000) }), env);
    expect(res.status).toBe(413);
    expect(send).not.toHaveBeenCalled();
  });

  it("validates again and answers 400 for a bad message", async () => {
    const { env, send } = makeEnv();
    const res = await run(post({ ...payload, email: "not-an-address" }), env);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ ok: false, error: "invalid-message" });
    expect(send).not.toHaveBeenCalled();
  });

  it("answers 400 for a page language it does not know", async () => {
    const { env, send } = makeEnv();
    const res = await run(post({ ...payload, lang: "fr" }), env);
    expect(res.status).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });

  it("answers 400 for JSON that does not parse", async () => {
    const { env } = makeEnv();
    expect((await run(post("{"), env)).status).toBe(400);
  });

  it("answers 503 not-configured when CONTACT_TO is missing", async () => {
    const { env, send } = makeEnv();
    const res = await run(post(payload), { EMAIL: env.EMAIL });
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ ok: false, error: "not-configured" });
    expect(send).not.toHaveBeenCalled();
  });

  it("answers 503 not-configured when CONTACT_TO is not an address", async () => {
    const { env, send } = makeEnv();
    const res = await run(post(payload), { ...env, CONTACT_TO: "nobody" });
    expect(res.status).toBe(503);
    expect(send).not.toHaveBeenCalled();
  });

  it("maps a binding error to the stable code send-failed", async () => {
    const err = Object.assign(new Error("recipient plan restricted"), {
      code: "E_RECIPIENT_PLAN_RESTRICTED",
    });
    const { env } = makeEnv(vi.fn(async () => { throw err; }));
    const res = await run(post(payload), env);
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ ok: false, error: "send-failed" });
  });

  it("logs only the Cloudflare code, never the message text", async () => {
    const err = Object.assign(new Error(`refused for ${TO}`), {
      code: "E_RECIPIENT_NOT_ALLOWED",
    });
    const { env } = makeEnv(vi.fn(async () => { throw err; }));
    const logs = vi.spyOn(console, "error").mockImplementation(() => {});
    await run(post(payload), env);
    expect(logs).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(logs.mock.calls)).toContain("E_RECIPIENT_NOT_ALLOWED");
    expect(JSON.stringify(logs.mock.calls)).not.toContain(TO);
  });

  it("never puts the destination in any response or log", async () => {
    const err = Object.assign(new Error(`no route to ${TO}`), { code: "E_X_Y" });
    const { env } = makeEnv(vi.fn(async () => { throw err; }));
    const spies = ["log", "warn", "error", "info"].map((m) =>
      vi.spyOn(console, m as "log").mockImplementation(() => {}),
    );
    const res = await run(post(payload), env);
    const seen = JSON.stringify([
      await res.text(),
      ...spies.map((s) => s.mock.calls),
    ]);
    expect(seen).not.toContain(TO);
  });
});
