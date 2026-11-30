import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { nextChatId } from "../../src/demo/messages-state";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import {
  directoryFor,
  entityOfPerson,
  groupDirectory,
  groupPerson,
  inScope,
  matchesEntry,
  mayStartAcross,
  personName,
} from "../../src/entities/directory";
import { AR_D, EN_D } from "../../src/entities/words-d";
import { entityTag, nameOf } from "../../src/messages/cross";
import {
  conversationRows,
  receiptOf,
  titleOf,
  totalUnread,
} from "../../src/messages/model";

const d = buildDemoData();
const P = d.people.personas();
const DAY = d.messages.now.slice(0, 10);
const as = (role: Role, on: boolean, extra: Partial<DemoState> = {})
  : DemoState => ({ ...INITIAL, role, ...extra,
  entities: { ...INITIAL.entities, groupView: on } });

describe("the group directory", () => {
  it("lists the 14 people with entity and job, no pay", () => {
    const list = groupDirectory(INITIAL.entities, DAY);
    expect(list).toHaveLength(14);
    expect(Object.keys(list[0]!).sort()).toEqual(["entityId",
      "entityName", "id", "job", "name"]);
    expect(entityOfPerson(INITIAL.entities, "grp-007", DAY)?.name.en)
      .toBe("Zarqan Gulf Services LLC");
  });

  it("follows a move: the current entity, not the home one", () => {
    const moves = [{ id: "m1", personId: "grp-001", from: "e-digital",
      to: "e-gulf", effective: "2026-10-01", reason: "x",
      costCentre: "GLF-OPS", pay: null, by: "x", on: DAY }];
    expect(entityOfPerson({ moves }, "grp-001", DAY)?.id).toBe("e-gulf");
    expect(entityOfPerson({ moves }, "grp-001", "2026-09-30")?.id)
      .toBe("e-digital");
  });

  it("is open to seats that may start a chat, not IT or the board", () => {
    for (const r of ["hr", "gm", "manager", "employee"] as const) {
      expect(mayStartAcross(as(r, true))).toBe(true);
      expect(directoryFor(as(r, true), DAY)).toHaveLength(14);
    }
    expect(directoryFor(as("it", true), DAY)).toEqual([]);
    expect(directoryFor(as("gm", true, { readOnly: true }), DAY))
      .toEqual([]);
    expect(directoryFor(as("hr", false), DAY)).toEqual([]);
  });

  it("filters by scope and searches the entity name too", () => {
    const list = groupDirectory(INITIAL.entities, DAY);
    expect(list.filter((e) => inScope(e, "mine"))).toHaveLength(0);
    expect(list.filter((e) => inScope(e, "other"))).toHaveLength(14);
    const gulf = list.filter((e) => matchesEntry(e, "gulf services"));
    expect(gulf.map((e) => e.id)).toEqual(["grp-007", "grp-008",
      "grp-009", "grp-010"]);
    expect(matchesEntry(list[0]!, "rania digital")).toBe(true);
  });

  it("names a group person without data.employee, in both languages",
    () => {
      expect(groupPerson("grp-004")?.name.en).toBe("Imran Qureshi");
      expect(personName(d, "grp-001", "en")).toBe("Rania Haddad");
      expect(personName(d, "grp-001", "ar")).toBe("رانيا حداد");
      expect(personName(d, P.hrId, "en"))
        .toBe(d.employee(P.hrId).name.en);
      expect(() => d.employee("grp-001")).toThrow();
      expect(nameOf(d, "grp-001")).toBe("Rania Haddad");
    });

  it("has the same words in both languages", () => {
    expect(Object.keys(AR_D).sort()).toEqual(Object.keys(EN_D).sort());
  });
});

describe("messages across entities", () => {
  const seeded = (s: DemoState) => conversationRows(d, s)
    .find((r) => r.conv.id === "chat-x-1");

  it("shows the inbound chat to HR and the GM only, with Group view on",
    () => {
      for (const r of ["hr", "gm"] as const) {
        const row = seeded(as(r, true));
        expect(row?.title).toBe("Handover with the sister company");
        expect(row?.unread).toBe(1);
      }
      for (const r of ["it", "manager", "employee"] as const) {
        expect(seeded(as(r, true))).toBeUndefined();
      }
    });

  it("counts in the unread badge and not at all while off", () => {
    expect(totalUnread(d, as("hr", true)))
      .toBe(totalUnread(d, as("hr", false)) + 1);
    expect(seeded(as("hr", false))).toBeUndefined();
    const off = as("hr", false);
    expect(conversationRows(d, off).map((r) => r.conv.id))
      .toEqual(conversationRows(d, INITIAL.role === "hr" ? INITIAL
        : { ...INITIAL, role: "hr" }).map((r) => r.conv.id));
  });

  it("puts the entity beside group people, and the bank in spanning chats",
    () => {
      const s = as("hr", true);
      expect(entityTag(d, s, "grp-001"))
        .toBe("Zarqan Digital Services FZ-LLC");
      expect(entityTag(d, s, P.gmId)).toBeNull();
      expect(entityTag(d, s, P.gmId, true)).toBe("Zarqan Demo Bank");
      expect(entityTag(d, as("hr", false), "grp-001")).toBeNull();
    });

  it("starts a direct chat with a group person: Sent then Delivered",
    () => {
      let s = as("hr", true);
      const id = nextChatId(s, "c");
      s = reduce(s, { type: "chat-start", conv: { id, kind: "direct",
        title: null, memberIds: [P.hrId, "grp-007"],
        posterIds: [P.hrId, "grp-007"], pinned: false } });
      const row = conversationRows(d, s).find((r) => r.conv.id === id)!;
      expect(row.title).toBe("Faisal Al Harbi");
      expect(titleOf(d, s, row.conv)).toBe("Faisal Al Harbi");
      s = reduce(s, { type: "chat-send", message: { id: nextChatId(s, "m"),
        conversationId: id, fromId: P.hrId, at: d.messages.now,
        text: "Hello", files: [], refs: [], replyToId: null,
        audience: null, poll: null, pinned: false } });
      expect(receiptOf(d, s, s.chatSent[0]!)).toBe("Delivered");
    });
});
