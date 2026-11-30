import { describe, expect, it } from "vitest";
import { fixedClock } from "./clock";
import { demoPush, DEMO_LINK } from "./push";
import type { PushMessage, PushPort } from "./ports";

function fake(answer: "granted" | "denied")
  : PushPort & { shown: PushMessage[] } {
  const shown: PushMessage[] = [];
  return {
    shown,
    requestPermission: async () => answer,
    showLocal: async (m) => { shown.push(m); },
    onTap: () => () => undefined,
  };
}

const clock = fixedClock(new Date("2026-11-26T08:30:00Z"));

describe("demoPush", () => {
  it("shows the English demo message when granted", async () => {
    const p = fake("granted");
    expect(await demoPush(p, clock, "en")).toBe("shown");
    expect(p.shown).toHaveLength(1);
    expect(p.shown[0]).toMatchObject({
      title: "Demo push", link: DEMO_LINK,
      id: "demo-2026-11-26T08:30:00.000Z",
    });
  });

  it("uses Arabic text for the Arabic locale", async () => {
    const p = fake("granted");
    await demoPush(p, clock, "ar");
    expect(p.shown[0]?.title).toBe("إشعار تجريبي");
  });

  it("shows nothing when permission is denied", async () => {
    const p = fake("denied");
    expect(await demoPush(p, clock, "en")).toBe("denied");
    expect(p.shown).toEqual([]);
  });
});
