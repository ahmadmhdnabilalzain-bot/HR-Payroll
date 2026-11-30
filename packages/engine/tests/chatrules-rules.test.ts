import { describe, expect, it } from "vitest";
import {
  activityLabel, advanceReadSeq, canEditMessage, canMessage, chatParams,
  CHAT_MESSAGES_AR, CHAT_MESSAGES_EN, cleanMessageText,
  customRetentionProblem, directKeyOf, findMentions, isRateLimited,
  retentionCutoff, retentionDays, seenBy, totalUnread, unreadCount,
} from "../src/chatrules";

const P = chatParams("2026-11-30");
const me = { userId: "u1", companyIds: ["c1"] };

describe("who may message whom", () => {
  it("allows people who share a company", () => {
    const them = { userId: "u2", companyIds: ["c1", "c2"] };
    expect(canMessage(me, them, new Set())).toBe(true);
  });
  it("refuses people with no shared company", () => {
    expect(canMessage(me, { userId: "u2", companyIds: ["c2"] }, new Set()))
      .toBe(false);
  });
  it("needs both sides to allow crossing", () => {
    const them = { userId: "u2", companyIds: ["c2"] };
    expect(canMessage(me, them, new Set(["c1"]))).toBe(false);
    expect(canMessage(me, them, new Set(["c1", "c2"]))).toBe(true);
  });
  it("never lets someone message themselves", () => {
    expect(canMessage(me, me, new Set(["c1"]))).toBe(false);
  });
  it("makes the direct key the same whoever starts", () => {
    expect(directKeyOf("b", "a")).toBe(directKeyOf("a", "b"));
  });
});

describe("unread", () => {
  const msgs = [
    { seq: 1, senderId: "a", deleted: false },
    { seq: 2, senderId: "me", deleted: false },
    { seq: 3, senderId: "a", deleted: true },
    { seq: 4, senderId: "a", deleted: false },
  ];
  it("counts others' live messages after the marker", () => {
    expect(unreadCount(msgs, 0, "me")).toBe(2);
    expect(unreadCount(msgs, 1, "me")).toBe(1);
  });
  it("moves the marker only forward", () => {
    expect(advanceReadSeq(5, 3)).toBe(5);
    expect(advanceReadSeq(5, 9.7)).toBe(9);
    expect(advanceReadSeq(5, Number.NaN)).toBe(5);
  });
  it("leaves muted conversations out of the badge", () => {
    expect(totalUnread([{ unread: 3, muted: false },
      { unread: 9, muted: true }, { unread: -2, muted: false }])).toBe(3);
  });
  it("lists the others who have seen a message", () => {
    const readers = [
      { userId: "a", name: "Sender", lastReadSeq: 9 },
      { userId: "b", name: "Reader", lastReadSeq: 5 },
      { userId: "c", name: "Late", lastReadSeq: 2 },
    ];
    expect(seenBy(readers, { seq: 4, senderId: "a" })).toEqual(["Reader"]);
  });
});

describe("message text", () => {
  it("strips control characters and folds blank lines", () => {
    const r = cleanMessageText("  hi\u0000 there\r\n\n\n\nbye\t ", P);
    expect(r).toEqual({ ok: true, text: "hi there\n\nbye" });
  });
  it("refuses an empty message with a code", () => {
    expect(cleanMessageText(" \n ", P))
      .toEqual({ ok: false, code: "CHAT_EMPTY", params: {} });
  });
  it("refuses a message over the limit", () => {
    expect(cleanMessageText("x".repeat(4001), P)).toEqual({ ok: false,
      code: "CHAT_TOO_LONG", params: { max: "4000", length: "4001" } });
    expect(cleanMessageText("x".repeat(4000), P).ok).toBe(true);
  });
  it("limits by rate", () => {
    expect(isRateLimited(19, P)).toBe(false);
    expect(isRateLimited(20, P)).toBe(true);
  });
});

describe("editing", () => {
  const now = Date.parse("2026-11-30T12:00:00Z");
  const m = { senderId: "me", createdAtMs: Date.parse("2026-11-30T00:00:00Z"),
    deletedAtMs: null };
  it("allows the sender within 24 hours", () => {
    expect(canEditMessage(m, "me", now, P)).toBe(true);
  });
  it("refuses others, deleted messages and late edits", () => {
    expect(canEditMessage(m, "x", now, P)).toBe(false);
    expect(canEditMessage({ ...m, deletedAtMs: now }, "me", now, P))
      .toBe(false);
    expect(canEditMessage(m, "me", Date.parse("2026-12-02T00:00:00Z"), P))
      .toBe(false);
  });
});

describe("mentions", () => {
  const people = [
    { userId: "1", name: "Ali" },
    { userId: "2", name: "Ali Khan" },
    { userId: "3", name: "Alison" },
  ];
  it("matches the longest name first", () => {
    expect(findMentions("hello @Ali Khan", people)).toEqual(["2"]);
  });
  it("needs a word boundary", () => {
    expect(findMentions("hi @Alison", people)).toEqual(["3"]);
  });
  it("finds several and ignores case", () => {
    expect(findMentions("@ali and @ALI KHAN", people).sort())
      .toEqual(["1", "2"]);
  });
});

describe("retention", () => {
  const now = Date.parse("2026-11-30T00:00:00Z");
  it("maps the choices to days", () => {
    expect(retentionDays("KEEP_ALWAYS", null, P)).toBeNull();
    expect(retentionDays("DAYS_90", null, P)).toBe(90);
    expect(retentionDays("YEAR_1", null, P)).toBe(365);
  });
  it("bounds a custom period", () => {
    expect(retentionDays("CUSTOM", 10, P)).toBe(90);
    expect(retentionDays("CUSTOM", 99999, P)).toBe(3650);
    expect(retentionDays("CUSTOM", null, P)).toBe(90);
  });
  it("gives the cutoff or null", () => {
    expect(retentionCutoff("KEEP_ALWAYS", null, now, P)).toBeNull();
    expect(retentionCutoff("DAYS_90", null, now, P))
      .toBe(Date.parse("2026-09-01T00:00:00Z"));
  });
  it("reports a bad custom period as a code", () => {
    expect(customRetentionProblem(null, P)?.code).toBe("CHAT_RETENTION_WHOLE");
    expect(customRetentionProblem(1.5, P)?.code).toBe("CHAT_RETENTION_WHOLE");
    expect(customRetentionProblem(30, P)).toEqual(
      { code: "CHAT_RETENTION_MIN", params: { min: "90" } });
    expect(customRetentionProblem(5000, P)?.code).toBe("CHAT_RETENTION_MAX");
    expect(customRetentionProblem(100, P)).toBeNull();
  });
});

describe("activity", () => {
  const now = Date.parse("2026-11-30T12:00:00Z");
  const ago = (min: number) => new Date(now - min * 60_000);
  it("reads as now, minutes, hours or days", () => {
    expect(activityLabel(null, now, P).code).toBe("CHAT_ACTIVE_NEVER");
    expect(activityLabel(ago(5), now, P).code).toBe("CHAT_ACTIVE_NOW");
    expect(activityLabel(ago(30), now, P))
      .toEqual({ code: "CHAT_ACTIVE_MINUTES", params: { n: "30" } });
    expect(activityLabel(ago(180), now, P).params).toEqual({ n: "3" });
    expect(activityLabel(ago(60 * 50), now, P))
      .toEqual({ code: "CHAT_ACTIVE_DAYS", params: { n: "2" } });
  });
});

describe("chat messages", () => {
  const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
  it("have the same keys and placeholders in both languages", () => {
    expect(Object.keys(CHAT_MESSAGES_AR).sort())
      .toEqual(Object.keys(CHAT_MESSAGES_EN).sort());
    for (const k of Object.keys(CHAT_MESSAGES_EN)) {
      expect(holes(CHAT_MESSAGES_AR[k]!)).toBe(holes(CHAT_MESSAGES_EN[k]!));
    }
  });
});
