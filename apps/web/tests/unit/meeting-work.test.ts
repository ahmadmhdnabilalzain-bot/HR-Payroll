import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import type { MeetingInput } from "../../src/meetings/model";
import { reduceMeetings } from "../../src/meetings/state";
import { meetingNotes, meetingTasks, nextDay }
  from "../../src/meetings/work";
import { AR, EN } from "../../src/meetings/words/home";

const d = buildDemoData();
const asOf = d.payCalendar().asOf;
const emp = personFor(d, "employee");
const mgr = personFor(d, "manager");

const input = (over: Partial<MeetingInput> = {}): MeetingInput => ({
  title: "Planning chat", agenda: "", organiserId: mgr, date: asOf,
  time: "11:00", durationMin: 30, link: "", inviteeIds: [emp],
  repeat: "none", oneOne: false, remindMin: 15, ...over });

const make = (s: DemoState, i: MeetingInput): DemoState =>
  reduceMeetings(s, { type: "meeting-create", input: i, by: i.organiserId,
    on: `${asOf}T08:00` });
const as = (s: DemoState, role: DemoState["role"]): DemoState =>
  ({ ...s, role });
const made = make(INITIAL, input());
const id = made.meetings.items.at(-1)?.id ?? "";

describe("meeting notes and tasks", () => {
  it("seeded meetings send nothing", () => {
    for (const role of ["hr", "gm", "manager", "employee"] as const) {
      expect(meetingNotes(d, as(INITIAL, role))).toEqual([]);
      expect(meetingTasks(d, as(INITIAL, role))).toEqual([]);
    }
  });
  it("a made meeting sends one invite and one to-do", () => {
    const s = as(made, "employee");
    const inv = meetingNotes(d, s).filter((n) => n.id.startsWith("mt-inv"));
    expect(inv).toHaveLength(1);
    expect(inv[0]?.href).toBe(`#/meetings/${id}`);
    expect(meetingTasks(d, s)).toHaveLength(1);
    expect(meetingNotes(d, as(made, "manager"))
      .some((n) => n.id.startsWith("mt-inv"))).toBe(false);
  });
  it("an answered invite stops the invite and the to-do", () => {
    const s = as(reduceMeetings(made, { type: "meeting-reply", id,
      personId: emp, by: emp, reply: "accepted", proposal: null, note: "",
      on: `${asOf}T09:00` }), "employee");
    expect(meetingTasks(d, s)).toEqual([]);
    expect(meetingNotes(d, s).some((n) => n.id.startsWith("mt-inv")))
      .toBe(false);
  });
  it("the organiser hears each reply", () => {
    const s = reduceMeetings(made, { type: "meeting-reply", id,
      personId: emp, by: emp, reply: "declined", proposal: null, note: "",
      on: `${asOf}T09:00` });
    const n = meetingNotes(d, as(s, "manager"))
      .filter((x) => x.id.startsWith("mt-rep"));
    expect(n).toHaveLength(1);
    expect(n[0]?.id).toBe(`mt-rep:${id}:${emp}:declined`);
  });
  it("a cancellation tells the invitee", () => {
    const s = reduceMeetings(made, { type: "meeting-cancel", id, by: mgr,
      on: `${asOf}T09:00` });
    const n = meetingNotes(d, as(s, "employee"));
    expect(n.map((x) => x.id)).toEqual([`mt-can:${id}:${emp}`]);
  });
  it("reminds on the day, and the day before for a 1 day reminder", () => {
    const today = meetingNotes(d, as(made, "employee"))
      .filter((n) => n.id.startsWith("mt-rem"));
    expect(today).toHaveLength(1);
    const eve = make(INITIAL, input({ date: nextDay(asOf),
      remindMin: 1440 }));
    expect(meetingNotes(d, as(eve, "employee"))
      .filter((n) => n.id.startsWith("mt-rem1"))).toHaveLength(1);
    const none = make(INITIAL, input({ remindMin: 0 }));
    expect(meetingNotes(d, as(none, "employee"))
      .some((n) => n.id.startsWith("mt-rem"))).toBe(false);
  });
  it("ids are unique and hold no slash", () => {
    const s = make(made, input({ title: "Second chat" }));
    const ids = (["employee", "manager"] as const).flatMap((r) =>
      [...meetingNotes(d, as(s, r)), ...meetingTasks(d, as(s, r))]
        .map((n) => n.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((x) => !x.includes("/"))).toBe(true);
  });
});

describe("home words", () => {
  const holes = (t: string): string => (t.match(/\{\w+\}/g) ?? []).sort()
    .join();
  it("Arabic matches English, with the same placeholders", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const k of Object.keys(EN)) {
      expect(holes(AR[k] ?? "")).toBe(holes(EN[k] ?? ""));
    }
  });
  it("never says approved", () => {
    expect(Object.values(EN).join(" ").toLowerCase()).not.toContain(
      "approved");
  });
});
