import { describe, expect, it } from "vitest";
import {
  audienceOf,
  buildDemoCompany,
  chatSeed,
  conversationsFor,
  homeRolePersonas,
  inAudience,
  MESSAGES_NOW,
  MESSAGES_PRIVACY,
  messagesFor,
  presenceOf,
} from "../src/index";
import { asText, BANNED_WORDS } from "./wpd-scan";

const c = buildDemoCompany();
const seed = chatSeed(c);
const persona = Object.fromEntries(homeRolePersonas(c).map((p) =>
  [p.role, p.employeeId])) as Record<"hr" | "gm" | "it" | "manager" |
  "employee", string>;

describe("WPE messages", () => {
  it("is the same on every call, at fixed demo times", () => {
    expect(asText(chatSeed(buildDemoCompany()))).toBe(asText(seed));
    for (const m of seed.messages) {
      expect(m.at).toMatch(/^2026-10-2[67]T\d{2}:\d{2}$/);
      expect(m.at <= MESSAGES_NOW).toBe(true);
    }
    const ids = seed.messages.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("seeds the shift chat, the document chat and the holiday note",
    () => {
      const shift = seed.conversations.find((x) => x.id === "dm-shift")!;
      expect(shift.memberIds).toEqual([persona.manager, persona.employee]);
      const doc = seed.conversations.find((x) => x.id === "dm-document")!;
      expect(doc.memberIds).toEqual([persona.hr, persona.employee]);
      const ann = seed.messages.find((m) => m.id === "ann-holiday")!;
      expect(ann.fromId).toBe(persona.gm);
      expect(ann.pinned).toBe(true);
      expect(ann.text).toMatch(/National Day/);
      // Both sides speak in every seeded private chat.
      for (const conv of seed.conversations.filter((x) =>
        x.kind === "direct")) {
        const from = new Set(seed.messages.filter((m) =>
          m.conversationId === conv.id).map((m) => m.fromId));
        expect(from.size).toBe(2);
      }
    });

  it("only HR and the GM post announcements", () => {
    const ann = seed.conversations.find((x) => x.kind === "announcements")!;
    expect(ann.posterIds.sort()).toEqual([persona.gm, persona.hr].sort());
    for (const m of seed.messages.filter((x) =>
      x.conversationId === ann.id)) {
      expect(ann.posterIds).toContain(m.fromId);
    }
  });

  it("a private chat reaches its members only, IT included", () => {
    for (const p of c.employees) {
      for (const conv of conversationsFor(c, p.id)) {
        expect(conv.memberIds).toContain(p.id);
      }
      for (const conv of seed.conversations) {
        if (conv.memberIds.includes(p.id)) continue;
        expect(messagesFor(c, conv.id, p.id)).toEqual([]);
      }
    }
    const it = conversationsFor(c, persona.it).map((x) => x.id);
    expect(it).not.toContain("dm-shift");
    expect(it).not.toContain("dm-document");
    expect(it).toContain("dm-it");
  });

  it("an announcement reaches its audience only", () => {
    const branch = seed.messages.find((m) => m.id === "ann-branches")!;
    const reach = audienceOf(c, branch.audience);
    expect(reach.length).toBeGreaterThan(0);
    expect(reach.length).toBeLessThan(audienceOf(c, null).length);
    expect(inAudience(c, branch.audience, persona.employee)).toBe(false);
    expect(messagesFor(c, "ch-announcements", persona.employee)
      .map((m) => m.id)).not.toContain("ann-branches");
    // HR and the GM see every announcement, theirs or not.
    for (const p of [persona.hr, persona.gm]) {
      expect(messagesFor(c, "ch-announcements", p).map((m) => m.id))
        .toContain("ann-branches");
    }
  });

  it("the pay run chat links the real bank details request", () => {
    const m = seed.messages.find((x) => x.id === "grp-pay-run-1")!;
    const ref = m.refs[0]!;
    expect(ref.kind).toBe("request");
    expect(ref.label).toMatch(/bank/);
  });

  it("presence is a word from attendance, or nothing", () => {
    const words = new Set(c.employees.map((e) => presenceOf(c, e.id)));
    for (const w of words) expect([null, "in", "out", "leave"]).toContain(w);
    expect(presenceOf(c, persona.employee)).toBe("in");
    expect(presenceOf(c, "emp-999")).toBeNull();
  });

  it("holds no authority wording and British spelling", () => {
    const text = asText(seed) + MESSAGES_PRIVACY;
    expect(text).not.toMatch(BANNED_WORDS);
    expect(text).not.toMatch(/complian(t|ce with)|certif/i);
    expect(text).not.toMatch(/\bcolor\b|\bcenter\b/);
  });
});
