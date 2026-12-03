import { describe, expect, it } from "vitest";
import { LIMITS, normalise, validate } from "../../src/lib/contact";
import { onRequestPost } from "../../functions/api/contact";
import type { Env } from "../../functions/_shared/types";

const good = { name: "Sara", email: "sara@example.ae", message: "Hello" };

describe("contact validation", () => {
  it("accepts a complete message and trims it", () => {
    const input = normalise({ ...good, name: "  Sara " });
    expect(input.name).toBe("Sara");
    expect(validate(input)).toEqual({});
  });
  it("requires each field", () => {
    expect(validate(normalise({}))).toEqual({
      name: "required",
      email: "required",
      message: "required",
    });
  });
  it("rejects a malformed address and over-long text", () => {
    expect(validate({ ...good, email: "sara@" }).email).toBe("email");
    const long = "x".repeat(LIMITS.message + 1);
    expect(validate({ ...good, message: long }).message).toBe("too-long");
  });
  it("ignores non-string values", () => {
    expect(normalise({ name: 3, email: null }).name).toBe("");
  });
});

const post = (body: unknown, env: Env = {}) =>
  onRequestPost({
    request: new Request("https://mubinflow.com/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    env,
  });

describe("POST /api/contact", () => {
  it("answers 422 with field errors for bad input", async () => {
    const res = await post({ name: "", email: "x", message: "" });
    expect(res.status).toBe(422);
  });
  it("answers 400 for a body that is not JSON", async () => {
    expect((await post("{")).status).toBe(400);
  });
  it("answers 503 until the sender binding is configured", async () => {
    expect((await post(good)).status).toBe(503);
    expect((await post(good, {})).status).toBe(503);
  });
  it("swallows honeypot submissions without sending", async () => {
    const res = await post({ ...good, website: "http://spam" });
    expect(res.status).toBe(200);
  });
});
