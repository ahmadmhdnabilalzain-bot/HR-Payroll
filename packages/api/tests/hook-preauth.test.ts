import { describe, expect, it } from "vitest";
import { INBOUND_BASIC } from "./helpers/email-in";
import { makeApp } from "./helpers/test-app";

/** Security review 2: hooks refuse before they buffer a body. */
function watchedBody(chunks: number) {
  const state = { pulled: 0 };
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      state.pulled++;
      if (state.pulled > chunks) controller.close();
      else controller.enqueue(new Uint8Array(1024).fill(120));
    },
  }, { highWaterMark: 0 });
  return { state, body };
}

const post = (app: { request: (p: string, i: RequestInit) => unknown },
  path: string, headers: Record<string, string>, body: ReadableStream) =>
  app.request(path, { method: "POST", headers, body,
    duplex: "half" } as RequestInit) as Promise<Response>;

describe("the email hook checks its credential before the body", () => {
  it("a missing or wrong credential never reads the body", async () => {
    const ctx = await makeApp();
    for (const auth of [undefined, `Basic ${Buffer.from("x:y")
      .toString("base64")}`]) {
      const { state, body } = watchedBody(50);
      const headers: Record<string, string> = {
        "content-type": "application/json" };
      if (auth !== undefined) headers.authorization = auth;
      const r = await post(ctx.app, "/v1/hooks/email/postmark", headers,
        body);
      expect(r.status).toBe(401);
      expect((await r.json() as { error: { code: string } }).error.code)
        .toBe("HOOK_SIGNATURE_INVALID");
      expect(state.pulled).toBe(0);
    }
  });

  it("the right credential still reads the body", async () => {
    const ctx = await makeApp();
    const { state, body } = watchedBody(2);
    const r = await post(ctx.app, "/v1/hooks/email/postmark", {
      "content-type": "application/json",
      authorization: `Basic ${Buffer.from(INBOUND_BASIC)
        .toString("base64")}` }, body);
    expect(state.pulled).toBeGreaterThan(0);
    expect(r.status).toBeGreaterThanOrEqual(400);
  });
});

describe("the WhatsApp hook keeps the default body cap", () => {
  it("refuses a body over 1 MiB with 413 before the signature",
    async () => {
    const ctx = await makeApp();
    const big = "x".repeat(1024 * 1024 + 1);
    const r = await ctx.app.request("/v1/hooks/whatsapp", {
      method: "POST", headers: { "content-type": "application/json",
        "content-length": String(big.length) }, body: big });
    expect(r.status).toBe(413);
  });

  it("a normal body reaches the signature check", async () => {
    const ctx = await makeApp();
    const r = await ctx.app.request("/v1/hooks/whatsapp", {
      method: "POST", headers: { "content-type": "application/json" },
      body: "{}" });
    expect(r.status).toBe(401);
  });
});
