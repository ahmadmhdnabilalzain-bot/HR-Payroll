import { describe, expect, it } from "vitest";
import {
  joinClaims,
  signHs256,
  verifyHs256,
} from "../src/meetings/adapters/livekit-jwt";

const SECRET = "s".repeat(32);
const NOW = 1_772_430_000;

describe("HS256 tokens", () => {
  it("sign then verify round-trips the claims", () => {
    const c = { iss: "k", nbf: NOW, exp: NOW + 60, video: { room: "r" } };
    expect(verifyHs256(signHs256(c, SECRET), SECRET, NOW)).toEqual(c);
  });
  it("a changed payload character fails", () => {
    const t = signHs256({ exp: NOW + 60, sub: "a" }, SECRET);
    const [h, p, s] = t.split(".");
    const flipped = p!.slice(0, -2) + (p!.at(-2) === "A" ? "B" : "A") +
      p!.at(-1);
    expect(verifyHs256(`${h}.${flipped}.${s}`, SECRET, NOW)).toBeNull();
    expect(verifyHs256(t, "x".repeat(32), NOW)).toBeNull();
  });
  it("an expired or not-yet-valid token fails (10 s skew)", () => {
    const t = signHs256({ nbf: NOW, exp: NOW + 60 }, SECRET);
    expect(verifyHs256(t, SECRET, NOW + 69)).not.toBeNull();
    expect(verifyHs256(t, SECRET, NOW + 71)).toBeNull();
    expect(verifyHs256(t, SECRET, NOW - 11)).toBeNull();
    expect(verifyHs256(signHs256({ nbf: NOW }, SECRET), SECRET, NOW))
      .toBeNull();
  });
  it("alg none is refused", () => {
    const b = (o: unknown) => Buffer.from(JSON.stringify(o))
      .toString("base64url");
    const t = `${b({ alg: "none", typ: "JWT" })}.${b({ exp: NOW + 60 })}.`;
    expect(verifyHs256(t, SECRET, NOW)).toBeNull();
  });
  it("join claims: a participant has no admin; exp - nbf is the ttl", () => {
    const c = joinClaims({ room: "r", identity: "u", displayName: "U",
      role: "participant", canPublish: true, canSubscribe: true,
      roomAdmin: false, ttlSeconds: 600 }, "key", NOW);
    expect((c.video as { roomAdmin: boolean }).roomAdmin).toBe(false);
    expect((c.exp as number) - (c.nbf as number)).toBe(600);
    expect(c.sub).toBe("u");
  });
});
