import { describe, expect, it, vi } from "vitest";
import { onRequest, onRequestPost } from "../../functions/api/contact";
import type { Env, ServiceBinding } from "../../functions/_shared/types";

const good = {
  name: "Sara",
  email: "sara@example.ae",
  message: "Hello",
  subject: "demo" as const,
  consent: true,
};

interface Fake {
  binding: ServiceBinding;
  calls: unknown[];
}

/** A stand-in for the contact-sender Worker behind its service binding. */
function fakeSender(reply: unknown = { ok: true }, status = 200): Fake {
  const calls: unknown[] = [];
  const binding: ServiceBinding = {
    fetch: vi.fn(async (request: Request) => {
      calls.push(await request.json());
      return Response.json(reply, { status });
    }),
  };
  return { binding, calls };
}

const jsonPost = (
  body: unknown,
  headers: Record<string, string> = {},
): Request =>
  new Request("https://mubinflow.com/api/contact", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const send = (request: Request, env: Env) =>
  onRequestPost({ request, env });

describe("POST /api/contact delivery", () => {
  it("hands a valid message and its page language to the sender", async () => {
    const sender = fakeSender();
    const res = await send(
      jsonPost(good, { referer: "https://mubinflow.com/ar/" }),
      { CONTACT_SENDER: sender.binding },
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(sender.calls).toEqual([{ ...good, lang: "ar" }]);
  });

  it("sends the language as en for English pages and unknown without a referer", async () => {
    const sender = fakeSender();
    const env = { CONTACT_SENDER: sender.binding };
    await send(jsonPost(good, { referer: "https://mubinflow.com/" }), env);
    await send(jsonPost(good), env);
    expect(sender.calls.map((c) => (c as { lang: string }).lang)).toEqual([
      "en",
      "unknown",
    ]);
  });

  it("answers 503 not-configured when the sender binding is missing", async () => {
    const res = await send(jsonPost(good), {});
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ ok: false, error: "not-configured" });
  });

  it("answers 503 not-configured when the sender reports it is not configured", async () => {
    const sender = fakeSender({ ok: false, error: "not-configured" }, 503);
    const res = await send(jsonPost(good), { CONTACT_SENDER: sender.binding });
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ ok: false, error: "not-configured" });
  });

  it("answers 502 send-failed when the sender reports a failure", async () => {
    const sender = fakeSender({ ok: false, error: "send-failed" }, 502);
    const res = await send(jsonPost(good), { CONTACT_SENDER: sender.binding });
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ ok: false, error: "send-failed" });
  });

  it("answers 502 send-failed when the sender cannot be reached", async () => {
    const binding: ServiceBinding = {
      fetch: vi.fn(async () => {
        throw new Error("connection reset");
      }),
    };
    const res = await send(jsonPost(good), { CONTACT_SENDER: binding });
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ ok: false, error: "send-failed" });
  });

  it("answers 502 when the sender answers with something that is not its result", async () => {
    const binding: ServiceBinding = {
      fetch: vi.fn(async () => new Response("<html>oops</html>", { status: 500 })),
    };
    const res = await send(jsonPost(good), { CONTACT_SENDER: binding });
    expect(res.status).toBe(502);
  });

  it("swallows honeypot submissions without calling the sender", async () => {
    const sender = fakeSender();
    const res = await send(jsonPost({ ...good, website: "http://spam" }), {
      CONTACT_SENDER: sender.binding,
    });
    expect(res.status).toBe(200);
    expect(sender.calls).toHaveLength(0);
  });

  it("answers 422 and does not call the sender for invalid input", async () => {
    const sender = fakeSender();
    const res = await send(jsonPost({ name: "", email: "x", message: "" }), {
      CONTACT_SENDER: sender.binding,
    });
    expect(res.status).toBe(422);
    expect(sender.calls).toHaveLength(0);
  });

  it("rejects a body larger than the limit with 413 before sending", async () => {
    const sender = fakeSender();
    const big = { ...good, message: "x".repeat(20 * 1024) };
    const res = await send(jsonPost(big), { CONTACT_SENDER: sender.binding });
    expect(res.status).toBe(413);
    expect(sender.calls).toHaveLength(0);
  });

  it("rejects an oversize declared length even if the body is short", async () => {
    const sender = fakeSender();
    const res = await send(
      jsonPost(good, { "content-length": String(10 * 1024 * 1024) }),
      { CONTACT_SENDER: sender.binding },
    );
    expect(res.status).toBe(413);
    expect(sender.calls).toHaveLength(0);
  });

  it("answers 415 for a content type the form does not send", async () => {
    const sender = fakeSender();
    const req = new Request("https://mubinflow.com/api/contact", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: "hello",
    });
    const res = await send(req, { CONTACT_SENDER: sender.binding });
    expect(res.status).toBe(415);
    expect(sender.calls).toHaveLength(0);
  });

  it("answers 400 for JSON that does not parse", async () => {
    const sender = fakeSender();
    const res = await send(jsonPost("{"), { CONTACT_SENDER: sender.binding });
    expect(res.status).toBe(400);
    expect(sender.calls).toHaveLength(0);
  });

  it("refuses a form-encoded body: only the page's JSON is accepted", async () => {
    for (const type of [
      "application/x-www-form-urlencoded",
      "multipart/form-data; boundary=x",
      "text/plain",
    ]) {
      const sender = fakeSender();
      const req = new Request("https://mubinflow.com/api/contact", {
        method: "POST",
        headers: { "content-type": type },
        body: new URLSearchParams({ ...good, consent: "on" }).toString(),
      });
      const res = await send(req, { CONTACT_SENDER: sender.binding });
      expect(res.status, type).toBe(415);
      expect(sender.calls).toHaveLength(0);
    }
  });

  it("refuses a post from another website, and takes one from its own", async () => {
    const post = (headers: Record<string, string>, url = "https://mubinflow.ae/api/contact") =>
      new Request(url, {
        method: "POST",
        headers: { "content-type": "application/json", ...headers },
        body: JSON.stringify(good),
      });
    const refused = [
      { origin: "https://evil.example" },
      { origin: "https://mubinflow.ae.evil.example" },
      { origin: "http://mubinflow.ae" },
      { origin: "null" },
      { "sec-fetch-site": "cross-site" },
      { "sec-fetch-site": "same-site" },
      { origin: "https://mubinflow.ae", "sec-fetch-site": "cross-site" },
    ];
    for (const headers of refused) {
      const sender = fakeSender();
      const res = await send(post(headers), { CONTACT_SENDER: sender.binding });
      expect(res.status, JSON.stringify(headers)).toBe(403);
      expect(await res.json()).toEqual({ ok: false, error: "cross-site" });
      expect(sender.calls).toHaveLength(0);
    }
    const accepted = [
      {},
      { origin: "https://mubinflow.ae", "sec-fetch-site": "same-origin" },
      { origin: "https://www.mubinflow.ae" },
      { origin: "https://mubinflow.com" },
      { origin: "https://www.mubinflow.com" },
      { origin: "https://mubinflow.pages.dev" },
      { "sec-fetch-site": "none" },
    ];
    for (const headers of accepted) {
      const sender = fakeSender();
      const res = await send(post(headers), { CONTACT_SENDER: sender.binding });
      expect(res.status, JSON.stringify(headers)).toBe(200);
    }
    // A local run or a per-deployment preview posts to its own origin.
    const local = post({ origin: "http://localhost:8788" }, "http://localhost:8788/api/contact");
    expect((await send(local, { CONTACT_SENDER: fakeSender().binding })).status).toBe(200);
  });

  it("answers 405 with Allow: POST for other methods", async () => {
    const req = new Request("https://mubinflow.com/api/contact", {
      method: "GET",
    });
    const res = await onRequest({ request: req, env: {} });
    expect(res.status).toBe(405);
    expect(res.headers.get("allow")).toBe("POST");
  });

  it("marks every answer no-store", async () => {
    const sender = fakeSender();
    const env = { CONTACT_SENDER: sender.binding };
    const answers = [
      await send(jsonPost(good), env),
      await send(jsonPost({}), env),
      await send(jsonPost("{"), env),
      await onRequest({
        request: new Request("https://mubinflow.com/api/contact"),
        env,
      }),
    ];
    for (const res of answers) {
      expect(res.headers.get("cache-control")).toBe("no-store");
    }
  });

  it("forwards the visitor IP to the sender in a header", async () => {
    const seen: Array<string | null> = [];
    const binding: ServiceBinding = {
      fetch: vi.fn(async (request: Request) => {
        seen.push(request.headers.get("x-visitor-ip"));
        return Response.json({ ok: true });
      }),
    };
    await send(jsonPost(good, { "cf-connecting-ip": "203.0.113.7" }), {
      CONTACT_SENDER: binding,
    });
    expect(seen).toEqual(["203.0.113.7"]);
  });

  it("sends no IP header when the request has none", async () => {
    const sender = fakeSender();
    await send(jsonPost(good), { CONTACT_SENDER: sender.binding });
    expect(sender.binding.fetch).toHaveBeenCalledTimes(1);
    const request = vi.mocked(sender.binding.fetch).mock.calls[0]?.[0];
    expect(request?.headers.get("x-visitor-ip")).toBeNull();
  });

  it("answers 429 rate-limited when the sender says the visitor is limited", async () => {
    const sender = fakeSender({ ok: false, error: "rate-limited" }, 429);
    const res = await send(jsonPost(good), { CONTACT_SENDER: sender.binding });
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ ok: false, error: "rate-limited" });
  });
});
