import { describe, expect, it } from "vitest";
import {
  MAX_MESSAGE_LENGTH,
  activityLabel,
  advanceReadSeq,
  canEditMessage,
  canMessage,
  cleanMessageText,
  customRetentionError,
  directKeyOf,
  findMentions,
  isRateLimited,
  retentionCutoff,
  retentionDays,
  seenBy,
  totalUnread,
  unreadCount,
} from "./rules";

describe("canMessage (access rule)", () => {
  const none = new Set<string>();
  it("allows people who share a company", () => {
    expect(canMessage({ userId: "a", companyIds: ["C1", "C2"] }, { userId: "b", companyIds: ["C2"] }, none)).toBe(true);
  });
  it("refuses people with no company in common", () => {
    expect(canMessage({ userId: "a", companyIds: ["C1"] }, { userId: "b", companyIds: ["C2"] }, none)).toBe(false);
  });
  it("allows across companies only when both sides' companies allow it", () => {
    const me = { userId: "a", companyIds: ["C1"] };
    const them = { userId: "b", companyIds: ["C2"] };
    expect(canMessage(me, them, new Set(["C1"]))).toBe(false);
    expect(canMessage(me, them, new Set(["C2"]))).toBe(false);
    expect(canMessage(me, them, new Set(["C1", "C2"]))).toBe(true);
  });
  it("refuses yourself and people with no active company", () => {
    expect(canMessage({ userId: "a", companyIds: ["C1"] }, { userId: "a", companyIds: ["C1"] }, none)).toBe(false);
    expect(canMessage({ userId: "a", companyIds: ["C1"] }, { userId: "b", companyIds: [] }, new Set(["C1"]))).toBe(
      false,
    );
  });
  it("gives the same direct key whoever starts", () => {
    expect(directKeyOf("x", "a")).toBe(directKeyOf("a", "x"));
  });
});

describe("unread arithmetic", () => {
  const messages = [
    { seq: 1, senderId: "a", deleted: false },
    { seq: 2, senderId: "b", deleted: false },
    { seq: 3, senderId: "b", deleted: true },
    { seq: 4, senderId: "b", deleted: false },
  ];
  it("counts others' messages after the read marker, not own or deleted ones", () => {
    expect(unreadCount(messages, 0, "a")).toBe(2);
    expect(unreadCount(messages, 2, "a")).toBe(1);
    expect(unreadCount(messages, 4, "a")).toBe(0);
    expect(unreadCount(messages, 0, "b")).toBe(1);
  });
  it("never moves the read marker backwards", () => {
    expect(advanceReadSeq(10, 4)).toBe(10);
    expect(advanceReadSeq(10, 12)).toBe(12);
    expect(advanceReadSeq(10, Number.NaN)).toBe(10);
    expect(advanceReadSeq(0, 7.9)).toBe(7);
  });
  it("leaves muted conversations out of the total and ignores bad counts", () => {
    expect(
      totalUnread([
        { unread: 3, muted: false },
        { unread: 5, muted: true },
        { unread: 2, muted: false },
      ]),
    ).toBe(5);
    expect(totalUnread([])).toBe(0);
    expect(totalUnread([{ unread: -1, muted: false }])).toBe(0);
  });
  it("lists who has seen a message, never the sender", () => {
    const readers = [
      { userId: "a", name: "Aisha", lastReadSeq: 9 },
      { userId: "b", name: "Bilal", lastReadSeq: 4 },
      { userId: "c", name: "Chen", lastReadSeq: 5 },
    ];
    expect(seenBy(readers, { seq: 5, senderId: "a" })).toEqual(["Chen"]);
  });
});

describe("message text", () => {
  it("trims, keeps line breaks and strips control characters", () => {
    expect(cleanMessageText("  hi\r\nthere\u0007  ")).toEqual({ ok: true, text: "hi\nthere" });
    expect(cleanMessageText("a\n\n\n\nb")).toEqual({ ok: true, text: "a\n\nb" });
  });
  it("keeps markup as plain text (it is escaped when shown)", () => {
    expect(cleanMessageText("<script>x</script>")).toEqual({ ok: true, text: "<script>x</script>" });
  });
  it("refuses empty and over-long messages", () => {
    expect(cleanMessageText("   ").ok).toBe(false);
    expect(cleanMessageText("x".repeat(MAX_MESSAGE_LENGTH)).ok).toBe(true);
    expect(cleanMessageText("x".repeat(MAX_MESSAGE_LENGTH + 1)).ok).toBe(false);
  });
  it("applies the rate limit at the allowance", () => {
    expect(isRateLimited(19)).toBe(false);
    expect(isRateLimited(20)).toBe(true);
  });
  it("lets only the sender edit, within 24 hours, while not deleted", () => {
    const now = new Date("2026-11-15T12:00:00Z");
    const message = { senderId: "a", createdAt: new Date("2026-11-14T13:00:00Z"), deletedAt: null };
    expect(canEditMessage(message, "a", now)).toBe(true);
    expect(canEditMessage(message, "b", now)).toBe(false);
    expect(canEditMessage({ ...message, createdAt: new Date("2026-11-14T11:59:00Z") }, "a", now)).toBe(false);
    expect(canEditMessage({ ...message, deletedAt: now }, "a", now)).toBe(false);
  });
});

describe("mentions", () => {
  const people = [
    { userId: "1", name: "Ali" },
    { userId: "2", name: "Ali Khan" },
    { userId: "3", name: "Maria Santos" },
  ];
  it("matches the longest name first", () => {
    expect(findMentions("Thanks @Ali Khan", people)).toEqual(["2"]);
    expect(findMentions("@ali and @Ali Khan", people).sort()).toEqual(["1", "2"]);
  });
  it("needs a word boundary and is case-insensitive", () => {
    expect(findMentions("@Alison please", people)).toEqual([]);
    expect(findMentions("cc @maria santos.", people)).toEqual(["3"]);
    expect(findMentions("email ali@x.com", people)).toEqual([]);
  });
});

describe("retention", () => {
  const now = new Date("2026-11-15T00:00:00Z");
  it("keeps always by default", () => {
    expect(retentionCutoff("KEEP_ALWAYS", null, now)).toBeNull();
  });
  it("computes cut-offs for the fixed choices", () => {
    expect(retentionCutoff("DAYS_90", null, now)?.toISOString()).toBe("2026-08-17T00:00:00.000Z");
    expect(retentionDays("YEAR_1", null)).toBe(365);
  });
  it("never keeps a custom period shorter than 90 days", () => {
    expect(retentionDays("CUSTOM", 30)).toBe(90);
    expect(retentionDays("CUSTOM", 400)).toBe(400);
    expect(retentionDays("CUSTOM", null)).toBe(90);
    expect(customRetentionError(30)).toMatch(/at least 90/);
    expect(customRetentionError(120)).toBeNull();
    expect(customRetentionError(null)).not.toBeNull();
  });
});

describe("activity label", () => {
  const now = new Date("2026-11-15T12:00:00Z");
  it("describes recent and older activity", () => {
    expect(activityLabel(new Date("2026-11-15T11:57:00Z"), now)).toBe("Active now");
    expect(activityLabel(new Date("2026-11-15T11:30:00Z"), now)).toBe("Active 30 min ago");
    expect(activityLabel(new Date("2026-11-13T12:00:00Z"), now)).toBe("Active 2 days ago");
    expect(activityLabel(null, now)).toBe("Not active yet");
  });
});
