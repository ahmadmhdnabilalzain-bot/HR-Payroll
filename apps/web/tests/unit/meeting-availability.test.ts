import { describe, expect, it } from "vitest";
import {
  findFree,
  isWeekend,
  statusOf,
  strip,
  type Facts,
  type Work,
} from "../../src/meetings/availability";
import { MEETINGS_INITIAL } from "../../src/meetings/model";

/**
 * Availability of people for a meeting slot (24dd): free, busy at
 * another meeting, on leave, off shift, not rostered, a weekend or a
 * public holiday. Demo today is Tuesday 27 Oct 2026.
 */
const DAY: Work = { parts: [{ start: 480, end: 1020 }] };
const facts = (o: Partial<Facts> = {}): Facts => ({
  meetings: MEETINGS_INITIAL.meetings.items,
  holiday: () => null, onLeave: () => false, roster: () => null,
  canSee: () => true, ...o });

describe("statusOf", () => {
  it("is free when nothing is in the way", () => {
    expect(statusOf(facts(), "emp-005", "2026-10-27", "11:00", 30).kind)
      .toBe("free");
  });
  it("is busy at an overlapping meeting and names it", () => {
    const s = statusOf(facts(), "emp-017", "2026-10-27", "09:15", 30);
    expect(s).toEqual({ kind: "busy", title: "Weekly team stand-up" });
    expect(statusOf(facts(), "emp-017", "2026-10-27", "09:30", 30).kind)
      .toBe("free");
  });
  it("sees a repeat of a weekly meeting", () => {
    expect(statusOf(facts(), "emp-017", "2026-11-03", "09:00", 30).kind)
      .toBe("busy");
  });
  it("a declined invitee is not busy; a cancelled meeting is not", () => {
    const items = MEETINGS_INITIAL.meetings.items.map((m) => m.id ===
      "MT-0001" ? { ...m, invitees: m.invitees.map((i) =>
        i.personId === "emp-017" ? { ...i, reply: "declined" as const }
          : i) } : m);
    expect(statusOf(facts({ meetings: items }), "emp-017", "2026-10-27",
      "09:00", 30).kind).toBe("free");
    const gone = items.map((m) => ({ ...m, cancelled: { by: "x",
      on: "2026-10-26T10:00" } }));
    expect(statusOf(facts({ meetings: gone }), "emp-016", "2026-10-27",
      "09:00", 30).kind).toBe("free");
  });
  it("reports leave, holiday and weekend before anything else", () => {
    expect(statusOf(facts({ onLeave: () => true }), "emp-017",
      "2026-10-27", "09:00", 30).kind).toBe("leave");
    expect(statusOf(facts({ holiday: () => "Eid" }), "emp-017",
      "2026-10-27", "09:00", 30)).toEqual({ kind: "holiday", name: "Eid" });
    expect(statusOf(facts(), "emp-005", "2026-10-31", "09:00", 30).kind)
      .toBe("weekend");
  });
  it("reads the roster: off shift, not rostered, on a weekend shift", () => {
    const f = facts({ roster: () => DAY });
    expect(statusOf(f, "emp-005", "2026-10-27", "07:00", 30).kind)
      .toBe("offShift");
    expect(statusOf(f, "emp-005", "2026-10-27", "16:45", 30).kind)
      .toBe("offShift");
    expect(statusOf(f, "emp-005", "2026-10-31", "09:00", 30).kind)
      .toBe("free");
    expect(statusOf(facts({ roster: () => ({ parts: [] }) }), "emp-005",
      "2026-10-27", "09:00", 30).kind).toBe("notRostered");
  });
});

describe("strip and findFree", () => {
  it("has one cell for each working hour", () => {
    const cells = strip(facts(), "emp-017", "2026-10-27");
    expect(cells).toHaveLength(12);
    expect(cells[0]?.time).toBe("07:00");
    expect(cells.find((c) => c.time === "09:00")?.status.kind)
      .toBe("busy");
  });
  it("proposes the next three slots, one a day, never a weekend", () => {
    const got = findFree(facts(), ["emp-017"], "2026-10-27", 30);
    expect(got).toHaveLength(3);
    expect(got[0]).toEqual({ date: "2026-10-27", time: "07:00" });
    expect(got.every((x) => !isWeekend(x.date))).toBe(true);
    expect(new Set(got.map((x) => x.date)).size).toBe(3);
  });
  it("skips a day when someone is away, and gives none if all are", () => {
    const f = facts({ onLeave: (_id, d) => d === "2026-10-27" });
    expect(findFree(f, ["emp-017"], "2026-10-27", 30)[0]?.date)
      .toBe("2026-10-28");
    expect(findFree(facts({ onLeave: () => true }), ["emp-017"],
      "2026-10-27", 30)).toEqual([]);
  });
  it("finds a time that suits everyone and is deterministic", () => {
    const a = findFree(facts(), ["emp-016", "emp-017"], "2026-10-27", 60);
    expect(a[0]?.time).toBe("07:00");
    expect(findFree(facts(), ["emp-016", "emp-017"], "2026-10-27", 60))
      .toEqual(a);
  });
  it("counts ten working days, not ten calendar days", () => {
    const f = facts({ holiday: (d) => d < "2026-11-09" ? "Break" : null });
    expect(findFree(f, ["emp-005"], "2026-10-27", 30)[0]?.date)
      .toBe("2026-11-09");
  });
});

describe("busy title privacy", () => {
  it("names the meeting only to someone who may read it", () => {
    const seen = statusOf(facts(), "emp-017", "2026-10-27", "09:15", 30);
    expect(seen.title).toBe("Weekly team stand-up");
    const hidden = statusOf(facts({ canSee: () => false }), "emp-017",
      "2026-10-27", "09:15", 30);
    expect(hidden).toEqual({ kind: "busy" });
    const { canSee: _c, ...bare } = facts();
    const none = statusOf(bare, "emp-017",
      "2026-10-27", "09:15", 30);
    expect(none).toEqual({ kind: "busy" });
  });
});
