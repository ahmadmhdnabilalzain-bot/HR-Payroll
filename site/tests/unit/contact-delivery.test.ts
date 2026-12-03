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
    const big = { ...good, message: "x".repeat(60 * 1024) };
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

  it("refuses bodies that are neither the script's JSON nor a plain form post", async () => {
    for (const type of ["multipart/form-data; boundary=x", "text/plain"]) {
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

  const formPost = (fields: Record<string, string>, headers: Record<string, string> = {}) =>
    new Request("https://mubinflow.ae/api/contact", {
      method: "POST",
      // A browser sends Origin with its own form post.
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        origin: "https://mubinflow.ae",
        ...headers,
      },
      body: new URLSearchParams(fields).toString(),
    });
  const formGood = { ...good, consent: "on" };
  const bareForm = (headers: Record<string, string>) =>
    new Request("https://mubinflow.ae/api/contact", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", ...headers },
      body: new URLSearchParams(formGood).toString(),
    });

  it("a form post must prove where it came from; without Origin or Sec-Fetch-Site it is refused", async () => {
    const refused = [
      {},
      { "sec-fetch-site": "cross-site" },
      { "sec-fetch-site": "none" },
      { origin: "https://evil.example" },
      { origin: "https://evil.example", "sec-fetch-site": "same-origin" },
    ];
    for (const headers of refused) {
      const sender = fakeSender();
      const res = await send(bareForm(headers), { CONTACT_SENDER: sender.binding });
      expect(res.status, JSON.stringify(headers)).toBe(403);
      // One plain line, never JSON and never a redirect to our pages.
      expect(res.headers.get("content-type")).toMatch(/^text\/plain/);
      expect(res.headers.get("location")).toBeNull();
      expect(await res.text()).not.toContain("{");
      expect(sender.calls).toHaveLength(0);
    }
    for (const headers of [{ origin: "https://mubinflow.ae" }, { "sec-fetch-site": "same-origin" }]) {
      const res = await send(bareForm(headers), { CONTACT_SENDER: fakeSender().binding });
      expect(res.status, JSON.stringify(headers)).toBe(303);
    }
    // The script's JSON path is unchanged: no headers is still accepted.
    expect((await send(jsonPost(good), { CONTACT_SENDER: fakeSender().binding })).status).toBe(200);
  });

  it("every other form-path outcome is a redirect to one of the fixed pages, never JSON", async () => {
    const env = { CONTACT_SENDER: fakeSender().binding };
    const pages = /^https:\/\/mubinflow\.ae\/(ar\/)?(sent|check-form|not-sent|maybe-sent)\/$/;
    const big = "x".repeat(60 * 1024);
    const cases: Request[] = [
      formPost({ ...formGood, message: big }),
      // A short declared length does not get a long body through.
      formPost({ ...formGood, message: big }, { "content-length": "20" }),
      formPost(formGood, { referer: "https://evil.example/ar/" }),
      formPost(formGood, { referer: "not a url" }),
      formPost({ ...formGood, subject: "nonsense" }),
    ];
    for (const request of cases) {
      const res = await send(request, env);
      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toMatch(pages);
      expect(await res.text()).toBe("");
    }
    const oversize = await send(formPost({ ...formGood, message: big }), env);
    expect(oversize.headers.get("location")).toBe("https://mubinflow.ae/not-sent/");
    // The lying length is judged too large, not accepted and not "check the form".
    const lying = await send(formPost({ ...formGood, message: big }, { "content-length": "20" }), env);
    expect(lying.headers.get("location")).toBe("https://mubinflow.ae/not-sent/");
    const lyingJson = await send(
      jsonPost({ ...good, message: big }, { "content-length": "20" }),
      env,
    );
    expect(lyingJson.status).toBe(413);
    expect(await lyingJson.json()).toEqual({ ok: false, error: "too-large" });
    // A hostile Referer can only choose the language of a fixed path.
    const hostile = await send(formPost(formGood, { referer: "https://evil.example/ar/x?next=//evil" }), env);
    expect(hostile.headers.get("location")).toBe("https://mubinflow.ae/ar/sent/");
  });

  it("gives the same verdict to the same input as JSON and as a form", async () => {
    const table: [string, Record<string, string>, number, string][] = [
      ["valid", {}, 200, "sent"],
      ["no name", { name: "" }, 422, "check-form"],
      ["bad address", { email: "sara@" }, 422, "check-form"],
      ["no message", { message: "  " }, 422, "check-form"],
      ["name too long", { name: "x".repeat(121) }, 422, "check-form"],
      ["unknown subject", { subject: "sales" }, 422, "check-form"],
      ["privacy subject", { subject: "privacy" }, 200, "sent"],
      ["other subject", { subject: "other" }, 200, "sent"],
      ["honeypot", { website: "http://spam" }, 200, "sent"],
    ];
    for (const [label, change, status, page] of table) {
      const env = { CONTACT_SENDER: fakeSender().binding };
      const asJson = await send(jsonPost({ ...good, ...change }), env);
      expect(asJson.status, `json: ${label}`).toBe(status);
      const asForm = await send(formPost({ ...formGood, ...change }), env);
      expect(asForm.headers.get("location"), `form: ${label}`).toBe(`https://mubinflow.ae/${page}/`);
    }
    // Consent: false in JSON, an unticked box (absent field) in a form.
    const env = { CONTACT_SENDER: fakeSender().binding };
    expect((await send(jsonPost({ ...good, consent: false }), env)).status).toBe(422);
    const { consent: _box, ...unticked } = formGood;
    void _box;
    expect((await send(formPost(unticked), env)).headers.get("location")).toBe(
      "https://mubinflow.ae/check-form/",
    );
  });

  it("a client that drops mid-body gets bad-request, not a crash", async () => {
    const broken = () =>
      new ReadableStream<Uint8Array>({
        pull(controller) {
          controller.error(new Error("connection reset"));
        },
      });
    const request = (type: string) =>
      new Request("https://mubinflow.ae/api/contact", {
        method: "POST",
        headers: { "content-type": type, origin: "https://mubinflow.ae" },
        body: broken(),
        // @ts-expect-error duplex is required by Node for a streamed body
        duplex: "half",
      });
    const env = { CONTACT_SENDER: fakeSender().binding };
    const asJson = await send(request("application/json"), env);
    expect(asJson.status).toBe(400);
    expect(await asJson.json()).toEqual({ ok: false, error: "bad-request" });
    const asForm = await send(request("application/x-www-form-urlencoded"), env);
    expect(asForm.headers.get("location")).toBe("https://mubinflow.ae/not-sent/");
  });

  it("a timeout is its own outcome: the mail may have gone", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    // The sender reports that the mail service did not confirm in time.
    const late = fakeSender({ ok: false, error: "send-timeout" }, 504);
    const asJson = await send(jsonPost(good), { CONTACT_SENDER: late.binding });
    expect(asJson.status).toBe(504);
    expect(await asJson.json()).toEqual({ ok: false, error: "send-timeout" });
    const asForm = await send(formPost(formGood), { CONTACT_SENDER: late.binding });
    expect(asForm.headers.get("location")).toBe("https://mubinflow.ae/maybe-sent/");
    vi.restoreAllMocks();
  });

  it("with scripts off: a form post is checked the same way and answered with a page", async () => {
    const sender = fakeSender();
    const env = { CONTACT_SENDER: sender.binding };
    const sent = await send(formPost(formGood, { referer: "https://mubinflow.ae/" }), env);
    expect(sent.status).toBe(303);
    expect(sent.headers.get("location")).toBe("https://mubinflow.ae/sent/");
    expect(await sent.text()).toBe("");
    expect(sender.calls).toEqual([{ ...good, lang: "en" }]);
    // Arabic page, Arabic result.
    const arabic = await send(formPost(formGood, { referer: "https://mubinflow.ae/ar/" }), env);
    expect(arabic.headers.get("location")).toBe("https://mubinflow.ae/ar/sent/");
    // No consent, or a missing field: nothing is sent.
    for (const fields of [{ ...formGood, consent: "" }, { ...formGood, name: "" }]) {
      const before = sender.calls.length;
      const res = await send(formPost(fields), env);
      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toBe("https://mubinflow.ae/check-form/");
      expect(sender.calls).toHaveLength(before);
    }
    // The sender refuses or the limit is hit: the "not sent" page.
    for (const [reply, status] of [[{ ok: false, error: "rate-limited" }, 429], [{ ok: false, error: "send-failed" }, 502]] as const) {
      const res = await send(formPost(formGood), { CONTACT_SENDER: fakeSender(reply, status).binding });
      expect(res.headers.get("location")).toBe("https://mubinflow.ae/not-sent/");
    }
    // The honeypot still swallows a bot's form post.
    const bot = await send(formPost({ ...formGood, website: "http://spam" }), { CONTACT_SENDER: fakeSender().binding });
    expect(bot.headers.get("location")).toBe("https://mubinflow.ae/sent/");
  });

  it("never answers 413 to the longest valid message, in JSON or as a form", async () => {
    // Worst cases: control characters (six bytes each in JSON) and
    // three-byte characters (nine bytes each when percent-encoded).
    for (const char of ["\u0001", "\u20ac", "ب", "x"]) {
      const longest = {
        ...good,
        name: char.repeat(120),
        message: `a${char.repeat(3998)}a`,
      };
      const sender = fakeSender();
      const env = { CONTACT_SENDER: sender.binding };
      expect((await send(jsonPost(longest), env)).status, `json ${char}`).toBe(200);
      const form = await send(formPost({ ...longest, consent: "on" }), env);
      expect(form.headers.get("location"), `form ${char}`).toBe("https://mubinflow.ae/sent/");
    }
  });

  it("stops reading at the cap when no length is declared", async () => {
    let pulled = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled += 1;
        controller.enqueue(new Uint8Array(8 * 1024).fill(120));
      },
    });
    const req = new Request("https://mubinflow.ae/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: stream,
      // @ts-expect-error duplex is required by Node for a streamed body
      duplex: "half",
    });
    expect(req.headers.get("content-length")).toBeNull();
    const sender = fakeSender();
    const res = await send(req, { CONTACT_SENDER: sender.binding });
    expect(res.status).toBe(413);
    expect(sender.calls).toHaveLength(0);
    // About 40 kB is the cap: it must not have read megabytes first.
    expect(pulled).toBeLessThan(12);
  });

  it("waits 25 seconds for the sender by default: longer than the sender's own 20", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.useFakeTimers();
    const { forwardToSender } = await import("../../functions/_shared/forward");
    let outcome: unknown;
    const fetch = vi.fn(() => new Promise<Response>(() => {}));
    void forwardToSender({ fetch }, { ...good, lang: "en" }, null, "ray-2").then((o) => {
      outcome = o;
    });
    // A real send takes 7 to 8 seconds; the sender itself gives up at 20.
    await vi.advanceTimersByTimeAsync(24_999);
    expect(outcome).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    expect(outcome).toEqual({ ok: false, error: "send-timeout" });
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("the wait covers reading the sender's answer, not only its headers", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const stalled = new Response(new ReadableStream<Uint8Array>({ pull() {} }), { status: 200 });
    const { forwardToSender } = await import("../../functions/_shared/forward");
    const outcome = await forwardToSender(
      { fetch: vi.fn(async () => stalled) },
      { ...good, lang: "en" },
      null,
      "ray-3",
      20,
    );
    expect(outcome).toEqual({ ok: false, error: "send-timeout" });
    expect(JSON.parse(String(error.mock.calls[0]?.[0]))).toMatchObject({ event: "contact.sender-timeout" });
    vi.restoreAllMocks();
  });

  it("refuses an address with control characters or direction marks, as JSON and as a form", async () => {
    const bad = [
      "sa\u0000ra@example.ae",
      "sara@exam\u202Eple.ae",
      "sara\u200F@example.ae",
      "sara@example\u0085.ae",
      "sa\u00ADra@example.ae",
      "sara\u2066@example.ae",
      "sara@example.ae\u007F",
    ];
    for (const email of bad) {
      const sender = fakeSender();
      const env = { CONTACT_SENDER: sender.binding };
      const asJson = await send(jsonPost({ ...good, email }), env);
      expect(asJson.status, JSON.stringify(email)).toBe(422);
      expect(await asJson.json()).toEqual({ ok: false, errors: { email: "email" } });
      const asForm = await send(formPost({ ...formGood, email }), env);
      expect(asForm.headers.get("location")).toBe("https://mubinflow.ae/check-form/");
      expect(sender.calls).toHaveLength(0);
    }
  });

  it("gives up on a sender that does not answer, logs it, and does not retry", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    // A sender that never answers and ignores the abort signal entirely.
    const aborted: boolean[] = [];
    const fetch = vi.fn((request: Request) => {
      request.signal.addEventListener("abort", () => aborted.push(true));
      return new Promise<Response>(() => {});
    });
    const { forwardToSender } = await import("../../functions/_shared/forward");
    const outcome = await forwardToSender({ fetch }, { ...good, lang: "en" }, null, "ray-1", 20);
    // Not "send-failed": the sender may still have sent the mail.
    expect(outcome).toEqual({ ok: false, error: "send-timeout" });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(aborted).toEqual([true]);
    const line = JSON.parse(String(error.mock.calls[0]?.[0])) as Record<string, unknown>;
    expect(line).toEqual({ level: "error", event: "contact.sender-timeout", requestId: "ray-1", afterMs: 20 });
    error.mockRestore();
  });

  it("carries one request id to the sender and logs an unreadable answer with it", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const seen: (string | null)[] = [];
    const binding: ServiceBinding = {
      fetch: vi.fn(async (request: Request) => {
        seen.push(request.headers.get("x-request-id"));
        return new Response("<html>bad gateway</html>", { status: 502 });
      }),
    };
    const res = await send(jsonPost(good, { "cf-ray": "8abc123-DXB" }), { CONTACT_SENDER: binding });
    expect(res.status).toBe(502);
    expect(seen).toEqual(["8abc123-DXB"]);
    const line = JSON.parse(String(error.mock.calls[0]?.[0])) as Record<string, unknown>;
    expect(line).toEqual({
      level: "error",
      event: "contact.sender-answer-unreadable",
      requestId: "8abc123-DXB",
      status: 502,
    });
    // Nothing the visitor typed is in any log line.
    expect(JSON.stringify(error.mock.calls)).not.toMatch(/Sara|sara@|Hello/);
    error.mockRestore();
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
