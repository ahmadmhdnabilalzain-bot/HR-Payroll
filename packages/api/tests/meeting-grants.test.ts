import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { grantFor, joinWindow } from "../src/meetings/grants";

const START = Date.parse("2026-03-02T06:00:00Z");
const END = START + 30 * 60_000;
const GRACE = 30 * 60_000;
const g = (nowMs: number, role: "host" | "cohost" | "participant" =
  "participant") => grantFor({ room: "r", userId: "u", displayName: "U",
  role, nowMs, meetingEndMs: END });

describe("join grants", () => {
  it("a participant at the start gets ten minutes and no admin", () => {
    const p = g(START);
    expect(p.ttlSeconds).toBe(600);
    expect(p.roomAdmin).toBe(false);
    expect(p.canPublish && p.canSubscribe).toBe(true);
  });
  it("never past the end plus the grace", () => {
    expect(g(END + GRACE - 300_000).ttlSeconds).toBe(300);
    expect(g(END + GRACE + 5_000).ttlSeconds).toBe(1);
  });
  it("hosts and co-hosts administer the room", () => {
    expect(g(START, "host").roomAdmin).toBe(true);
    expect(g(START, "cohost").roomAdmin).toBe(true);
  });
  it("the window opens 15 minutes before and closes 30 after", () => {
    expect(joinWindow(START, END)).toEqual({ opensMs: START - 900_000,
      closesMs: END + GRACE });
  });
  it("ttl stays in 1..600 and inside the window", () => {
    const w = joinWindow(START, END);
    fc.assert(fc.property(fc.integer({ min: w.opensMs,
      max: w.closesMs - 1000 }),
      (now) => {
        const t = g(now).ttlSeconds;
        expect(t).toBeGreaterThanOrEqual(1);
        expect(t).toBeLessThanOrEqual(600);
        expect(now + t * 1000).toBeLessThanOrEqual(END + GRACE);
      }));
  });
});
