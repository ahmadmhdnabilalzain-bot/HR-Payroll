import { describe, expect, it } from "vitest";
import { waitingCount } from "../../src/demo/approvals";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import type { ChatMessage } from "../../src/demo/data/messages-types";
import { nextChatId } from "../../src/demo/messages-state";
import { parseHash } from "../../src/demo/route";
import {
  INITIAL,
  reduce,
  type Action,
  type DemoState,
  type Role,
} from "../../src/demo/state";
import { inboxNotes, unreadCount } from "../../src/home/inbox/model";
import {
  acksOf,
  conversationRows,
  convFor,
  directWith,
  matchesRow,
  messageNotes,
  messagesIn,
  pollOf,
  receiptOf,
  refHref,
  seenBy,
  totalUnread,
} from "../../src/messages/model";
import { messageHref } from "../../src/messages/MessageButton";
import { ALL_AREAS } from "../../src/nav/areas";
import { mayOpen } from "../../src/nav/registry";
import { findMoney } from "../../src/ui/moneyScan";
import { maskMoney } from "../../src/ui/mask";

const d = buildDemoData();
const ROLES: readonly Role[] = ["hr", "gm", "manager", "employee", "it"];
const P = d.people.personas();
const as = (role: Role, s: DemoState = INITIAL): DemoState =>
  ({ ...s, role });
const run = (s: DemoState, ...acts: Action[]): DemoState =>
  acts.reduce(reduce, s);

const msg = (s: DemoState, conversationId: string, fromId: string,
  text: string, extra: Partial<ChatMessage> = {}): ChatMessage => ({
  id: nextChatId(s, "m"), conversationId, fromId, at: d.messages.now, text,
  files: [], refs: [], replyToId: null, audience: null, poll: null,
  pinned: false, ...extra });

describe("messages: the area and the route", () => {
  it("is live for every role, the IT manager too, with no tabs", () => {
    const a = ALL_AREAS.find((x) => x.id === "me.messages")!;
    expect(a.status).toBe("live");
    expect(ALL_AREAS.filter((x) => x.group === a.group)).toHaveLength(1);
    for (const role of ROLES) {
      for (const h of ["#/messages", "#/messages/dm-shift",
        "#/messages/to/emp-017", "#/messages/new"]) {
        expect(mayOpen(role, parseHash(h))).toBe(true);
      }
    }
  });

  it("MessageButton links to the stable to/<person> route", () => {
    expect(messageHref("emp-017")).toBe("#/messages/to/emp-017");
  });
});

describe("messages: privacy by design", () => {
  const seed = d.messages.seed();
  it("each role sees only the conversations it is in", () => {
    for (const role of ROLES) {
      const s = as(role);
      const me = d.people.personas()[`${role === "it" ? "it"
        : role}Id` as keyof typeof P];
      for (const r of conversationRows(d, s)) {
        expect(r.conv.memberIds).toContain(me);
      }
      for (const c of seed.conversations) {
        if (c.memberIds.includes(me)) continue;
        expect(convFor(d, s, c.id)).toBeNull();
        expect(messagesIn(d, s, c.id)).toEqual([]);
      }
    }
  });

  it("IT opens neither the shift chat nor the HR document chat", () => {
    const s = as("it");
    const ids = conversationRows(d, s).map((r) => r.conv.id);
    expect(ids).toContain("dm-it");
    expect(ids).not.toContain("dm-shift");
    expect(ids).not.toContain("dm-document");
    // Search finds nothing of a chat IT is not in.
    expect(conversationRows(d, s).filter((r) =>
      matchesRow(d, s, r, "Thursday swap")).map((r) => r.conv.id))
      .not.toContain("dm-shift");
  });

  it("a role switch with a thread open still checks the viewer", () => {
    const s = as("employee");
    expect(convFor(d, s, "dm-document")).not.toBeNull();
    expect(convFor(d, as("gm", s), "dm-document")).toBeNull();
  });

  it("a private message leaves no audit line, not even who to whom", () => {
    const s = as("hr");
    const a: Action = { type: "chat-send",
      message: msg(s, "dm-document", P.hrId, "Private words") };
    expect(auditFor(a, s, d)).toBeNull();
    expect(auditFor({ type: "chat-start", conv: { id: "c", kind: "direct",
      title: null, memberIds: [P.hrId, P.gmId], posterIds: [],
      pinned: false } }, s, d)).toBeNull();
  });

  it("HR sees her post to a department she is not in; others do not",
    () => {
      const hr = as("hr");
      const dept = d.people.departments().find((x) =>
        x.id !== d.people.person(P.hrId)!.departmentId &&
        x.id !== d.people.person(P.employeeId)!.departmentId)!;
      const m = msg(hr, "ch-announcements", P.hrId, "For one team", {
        audience: { kind: "department", id: dept.id, label: dept.name.en } });
      const s = run(hr, { type: "chat-send", message: m });
      expect(messagesIn(d, s, "ch-announcements").map((x) => x.id))
        .toContain(m.id);
      expect(messagesIn(d, as("employee", s), "ch-announcements")
        .map((x) => x.id)).not.toContain(m.id);
      expect(seenBy(d, s, m).of).toBeGreaterThan(0);
    });

  it("announcements and acknowledgements do, without the words", () => {
    const s = as("gm");
    const a: Action = { type: "chat-send", message: msg(s,
      "ch-announcements", P.gmId, "Office closes at AED 12,500 secret",
      { audience: { kind: "all", id: null, label: "Everyone" } }) };
    const e = auditFor(a, s, d)!;
    expect(e.action).toBe("people.announcement-posted");
    expect(e.summary).not.toMatch(/secret|AED/);
    const k = auditFor({ type: "chat-ack", by: P.employeeId,
      messageId: "ann-holiday", at: d.messages.now }, as("employee"), d)!;
    expect(k.action).toBe("people.announcement-acknowledged");
  });
});

describe("messages: the session slice", () => {
  it("sending appends; the same id twice is kept once", () => {
    const s = as("hr");
    const m = msg(s, "dm-document", P.hrId, "Hello");
    const one = run(s, { type: "chat-send", message: m });
    expect(one.chatSent).toEqual([m]);
    expect(run(one, { type: "chat-send", message: m }).chatSent)
      .toHaveLength(1);
    expect(messagesIn(d, one, "dm-document").at(-1)).toEqual(m);
  });

  it("a new chat shows Delivered, then Seen once the other reads it",
    () => {
      const hr = as("hr");
      expect(directWith(d, hr, P.itId)).toBeNull();
      const conv = { id: nextChatId(hr, "c"), kind: "direct" as const,
        title: null, memberIds: [P.hrId, P.itId],
        posterIds: [P.hrId, P.itId], pinned: false };
      const s1 = run(hr, { type: "chat-start", conv });
      const m = msg(s1, conv.id, P.hrId, "Can you reset my access?");
      const s2 = run(s1, { type: "chat-send", message: m });
      expect(directWith(d, s2, P.itId)?.id).toBe(conv.id);
      expect(["Sent", "Delivered"]).toContain(receiptOf(d, s2, m));
      // Nobody replies on their own.
      expect(messagesIn(d, s2, conv.id)).toHaveLength(1);
      const it = as("it", s2);
      expect(totalUnread(d, it)).toBeGreaterThan(0);
      expect(messageNotes(d, it).map((n) => n.href))
        .toContain(`#/messages/${conv.id}`);
      const s3 = run(it, { type: "chat-read", by: P.itId,
        conversationId: conv.id, messageId: m.id });
      expect(receiptOf(d, as("hr", s3), m)).toBe("Seen");
    });

  it("seeded threads show both sides and unread for the right people",
    () => {
      const mgr = conversationRows(d, as("manager"));
      expect(mgr.find((r) => r.conv.id === "dm-shift")?.unread).toBe(1);
      const emp = conversationRows(d, as("employee"));
      expect(emp.find((r) => r.conv.id === "dm-document")?.unread).toBe(1);
      expect(emp[0]?.conv.kind).toBe("announcements");
    });

  it("acknowledging and voting count once per person", () => {
    const s = as("employee");
    const ann = messagesIn(d, s, "ch-announcements")
      .find((m) => m.id === "ann-holiday")!;
    const before = acksOf(d, s, ann).length;
    const s1 = run(s, { type: "chat-ack", by: P.employeeId,
      messageId: ann.id, at: d.messages.now }, { type: "chat-ack",
      by: P.employeeId, messageId: ann.id, at: d.messages.now });
    expect(acksOf(d, s1, ann).length).toBe(before + 1);
    const poll = messagesIn(d, s, "ch-announcements")
      .find((m) => m.poll !== null)!;
    const total = (st: DemoState): number =>
      pollOf(d, st, poll)!.reduce((n, o) => n + o.votes, 0);
    const v1 = run(s, { type: "chat-vote", by: P.employeeId,
      messageId: poll.id, optionId: "a" });
    const v2 = run(v1, { type: "chat-vote", by: P.employeeId,
      messageId: poll.id, optionId: "b" });
    expect(total(v2)).toBe(total(s) + 1);
    expect(pollOf(d, v2, poll)!.find((o) => o.mine)?.id).toBe("b");
    const seen = seenBy(d, as("gm"), ann);
    expect(seen.of).toBeGreaterThan(seen.seen);
  });

  it("messages never add to Waiting for a decision", () => {
    for (const role of ["hr", "gm"] as const) {
      const s = as(role);
      const before = waitingCount(d, s);
      const after = run(s, { type: "chat-send", message: msg(s,
        "ch-announcements", P.hrId, "Note", { audience: null }) },
      { type: "chat-ack", by: P.gmId, messageId: "ann-poll",
        at: d.messages.now });
      expect(waitingCount(d, after)).toBe(before);
    }
    expect(waitingCount(d, as("hr"))).toBe(4);
  });
});

describe("messages: the bell", () => {
  it("unread chats ring the bell and reading them clears the count", () => {
    for (const role of ROLES) {
      const s = as(role);
      const ids = inboxNotes(d, s).filter((n) => n.unread).map((n) => n.id);
      const read = run(s, { type: "notes-read", ids });
      expect(unreadCount(d, read)).toBe(0);
    }
    const emp = inboxNotes(d, as("employee"));
    const chat = emp.find((n) => n.source.id === "dm-document")!;
    expect(chat.title).toBe(`New message from ` +
      `${d.employee(P.hrId).name.en}`);
    expect(chat.href).toBe("#/messages/dm-document");
  });
});

describe("messages: hidden amounts and links", () => {
  it("every seeded word, file and link label masks clean", () => {
    const words = d.messages.seed().messages.flatMap((m) => [m.text,
      ...m.files.flatMap((f) => [f.name, f.sizeText]),
      ...m.refs.map((r) => r.label)]);
    for (const w of words) expect([w, findMoney(maskMoney(w))])
      .toEqual([w, []]);
    expect(words.some((w) => findMoney(w).length > 0)).toBe(true);
  });

  it("a payslip line opens only for those who may see that pay", () => {
    const ref = { kind: "payslip-line" as const, id: P.employeeId,
      label: "Overtime" };
    expect(refHref(d, as("employee"), ref))
      .toBe(`#/people/${P.employeeId}/payslip`);
    expect(refHref(d, as("it"), ref)).toBeNull();
    expect(refHref(d, as("manager"), ref)).toBeNull();
  });
});
