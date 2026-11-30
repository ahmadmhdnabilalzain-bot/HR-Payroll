import { describe, expect, it } from "vitest";
import { meetingsWeek } from "../../src/desk/week/model";
import { meetingAudit } from "../../src/meetings/audit";
import { feedEntries } from "../../src/meetings/feed";
import {
  MEETINGS_INITIAL,
  idOf,
  type MeetingInput,
  type Minutes,
  type MeetingsSlice,
} from "../../src/meetings/model";
import {
  MEETING_ACTIONS,
  reduceMeetings,
  type MeetingAction,
} from "../../src/meetings/state";

/** The meetings reducer and its audit lines (LEDGER 24dd). */
type Host = MeetingsSlice & { role: string; readOnly: boolean };
const host = (o: Partial<Host> = {}): Host => ({ ...MEETINGS_INITIAL,
  role: "employee", readOnly: false, ...o });
const ON = "2026-10-27T09:00";
const input = (o: Partial<MeetingInput> = {}): MeetingInput => ({
  title: "Quarter plan", agenda: "Goals", organiserId: "emp-016",
  date: "2026-10-29", time: "10:00", durationMin: 30,
  link: "https://meet.example.test/x", inviteeIds: ["emp-017", "emp-018"],
  repeat: "none", oneOne: false, remindMin: 15, ...o });
const create = (s: Host, i: MeetingInput = input()): Host =>
  reduceMeetings(s, { type: "meeting-create", input: i,
    by: i.organiserId, on: ON });
const minutes = (by = "emp-016"): Minutes => ({ notes: "n", summary: [],
  decisions: [], open: [], by, on: ON, tasks: [{ id: "p1",
    ownerId: "emp-017", title: "Send the plan", due: "2026-10-30",
    state: "proposed", taskId: null, rule: "r" }] });
const NEW = idOf(MEETINGS_INITIAL.meetings.seq);
const find = (s: Host, id: string) =>
  s.meetings.items.find((m) => m.id === id)!;

describe("create", () => {
  it("adds a meeting with pending invitees and the next id", () => {
    const s = create(host());
    const m = find(s, NEW);
    expect(s.meetings.seq).toBe(MEETINGS_INITIAL.meetings.seq + 1);
    expect(m.invitees.map((i) => i.reply)).toEqual(["pending", "pending"]);
    expect(m.made).toBe(true);
    expect(m.cancelled).toBeNull();
  });
  it("refuses bad input and someone else's organiser", () => {
    const s = host();
    expect(create(s, input({ title: "ab" }))).toBe(s);
    expect(create(s, input({ link: "http://x.test" }))).toBe(s);
    expect(create(s, input({ date: "2026-10-01" }))).toBe(s);
    expect(create(s, input({ inviteeIds: [] }))).toBe(s);
    expect(create(s, input({ oneOne: true }))).toBe(s);
    expect(reduceMeetings(s, { type: "meeting-create", input: input(),
      by: "emp-001", on: ON })).toBe(s);
  });
  it("refuses everything on the read-only board", () => {
    const s = host({ readOnly: true });
    expect(create(s)).toBe(s);
  });
});

describe("replies and time", () => {
  const made = (): Host => create(host());
  const reply = (s: Host, who: string, reply: "accepted" | "declined" |
    "proposed", proposal = null as { date: string; time: string } | null):
    Host => reduceMeetings(s, { type: "meeting-reply", id: NEW,
    personId: who, by: who, reply, proposal, note: "ok", on: ON });
  it("accepts, declines and takes the reply back", () => {
    let s = reply(made(), "emp-017", "accepted");
    expect(find(s, NEW).invitees[0]?.reply).toBe("accepted");
    s = reply(s, "emp-017", "declined");
    expect(find(s, NEW).invitees[0]?.reply).toBe("declined");
    s = reduceMeetings(s, { type: "meeting-reply-undo", id: NEW,
      personId: "emp-017", by: "emp-017" });
    expect(find(s, NEW).invitees[0]?.reply).toBe("pending");
  });
  it("needs a proposal to propose, and only an invitee replies", () => {
    const s = made();
    expect(reply(s, "emp-017", "proposed")).toBe(s);
    expect(reply(s, "emp-001", "accepted")).toBe(s);
  });
  it("the organiser takes a proposed time; others wait again", () => {
    const p = { date: "2026-10-30", time: "15:00" };
    let s = reply(made(), "emp-017", "proposed", p);
    const by = (b: string) => reduceMeetings(s, { type: "meeting-take-time",
      id: NEW, personId: "emp-017", by: b, on: ON });
    expect(by("emp-018")).toBe(s);
    s = by("emp-016");
    const m = find(s, NEW);
    expect([m.date, m.time]).toEqual([p.date, p.time]);
    expect(m.invitees.map((i) => i.reply)).toEqual(["accepted", "pending"]);
  });
});

describe("replies are the invitee's own", () => {
  const s0 = create(host());
  it("refuses a reply or an undo made by someone else", () => {
    expect(reduceMeetings(s0, { type: "meeting-reply", id: NEW,
      personId: "emp-017", by: "emp-016", reply: "declined",
      proposal: null, note: "", on: ON })).toBe(s0);
    const s = reduceMeetings(s0, { type: "meeting-reply", id: NEW,
      personId: "emp-017", by: "emp-017", reply: "accepted",
      proposal: null, note: "", on: ON });
    expect(reduceMeetings(s, { type: "meeting-reply-undo", id: NEW,
      personId: "emp-017", by: "emp-001" })).toBe(s);
  });
  const propose = (date: string, time: string, on = ON): Host =>
    reduceMeetings(s0, { type: "meeting-reply", id: NEW,
      personId: "emp-017", by: "emp-017", reply: "proposed",
      proposal: { date, time }, note: "", on });
  it("refuses a proposal in the past, out of hours or past midnight",
    () => {
      expect(propose("2026-10-26", "10:00")).toBe(s0);
      expect(propose("2026-10-30", "06:30")).toBe(s0);
      expect(propose("2026-10-30", "19:30")).toBe(s0);
      expect(propose("2026-10-30", "xx")).toBe(s0);
      expect(propose("2026-10-30", "15:00")).not.toBe(s0);
      expect(propose("2026-10-27", "15:00")).not.toBe(s0);
    });
  it("will not move the meeting to a proposal that is now past", () => {
    const s = propose("2026-10-28", "15:00");
    const late = "2026-10-29T09:00";
    expect(reduceMeetings(s, { type: "meeting-take-time", id: NEW,
      personId: "emp-017", by: "emp-016", on: late })).toBe(s);
  });
});

describe("cancel, minutes and tasks", () => {
  const made = (): Host => create(host());
  const cancel = (s: Host, by: string): Host => reduceMeetings(s,
    { type: "meeting-cancel", id: NEW, by, on: ON });
  it("the organiser and HR cancel; others cannot", () => {
    const s = made();
    expect(cancel(s, "emp-017")).toBe(s);
    expect(find(cancel(s, "emp-016"), NEW).cancelled?.by).toBe("emp-016");
    expect(find(reduceMeetings({ ...s, role: "hr" }, { type:
      "meeting-cancel", id: NEW, by: "emp-001", on: ON }), NEW).cancelled)
      .not.toBeNull();
  });
  it("a cancelled meeting takes no more changes", () => {
    const s = cancel(made(), "emp-016");
    expect(reduceMeetings(s, { type: "meeting-reply", id: NEW,
      personId: "emp-017", by: "emp-017", reply: "accepted",
      proposal: null, note: "", on: ON })).toBe(s);
  });
  it("saves minutes, then edits, accepts, skips and undoes a task", () => {
    const run = (s: Host, a: MeetingAction): Host => reduceMeetings(s, a);
    let s = run(made(), { type: "meeting-minutes", id: NEW,
      minutes: minutes() });
    expect(run(s, { type: "meeting-minutes", id: NEW,
      minutes: minutes("emp-017") })).toBe(s);
    s = run(s, { type: "meeting-task-edit", id: NEW, task: "p1",
      by: "emp-016", title: "Send the new plan", ownerId: "emp-017",
      due: "2026-10-31" });
    expect(find(s, NEW).minutes?.tasks[0]?.title).toBe("Send the new plan");
    s = run(s, { type: "meeting-task-accept", id: NEW, task: "p1",
      by: "emp-016", taskId: "T-1" });
    expect(find(s, NEW).minutes?.tasks[0]?.state).toBe("accepted");
    s = run(s, { type: "meeting-task-undo", id: NEW, task: "p1",
      by: "emp-016" });
    s = run(s, { type: "meeting-task-skip", id: NEW, task: "p1",
      by: "emp-016" });
    expect(find(s, NEW).minutes?.tasks[0]?.state).toBe("skipped");
    expect(run(s, { type: "meeting-task-skip", id: NEW, task: "p1",
      by: "emp-017" })).toBe(s);
  });
  it("does not accept a task with no owner or due day", () => {
    const m = minutes();
    m.tasks[0] = { ...m.tasks[0]!, ownerId: null };
    const s = reduceMeetings(made(), { type: "meeting-minutes", id: NEW,
      minutes: m });
    expect(reduceMeetings(s, { type: "meeting-task-accept", id: NEW,
      task: "p1", by: "emp-016", taskId: "T-1" })).toEqual(s);
  });
});

describe("audit and determinism", () => {
  const ctx = (s: Host) => ({ s: { meetings: s.meetings } as never,
    d: {} as never, who: "Jose", make: (action: string, area: string,
      subject: object, summary: string) => ({ action, area, actorId: "x",
      on: "2026-10-27", subject, summary }) as never });
  const sample = (type: MeetingAction["type"]): MeetingAction => {
    const base = { id: "MT-0001", personId: "emp-017", by: "emp-016",
      on: ON, task: "p1" };
    const all: Record<MeetingAction["type"], MeetingAction> = {
      "meeting-create": { type: "meeting-create", input: input(),
        by: "emp-016", on: ON },
      "meeting-reply": { type: "meeting-reply", ...base,
        reply: "accepted", proposal: null, note: "" },
      "meeting-reply-undo": { type: "meeting-reply-undo", ...base },
      "meeting-take-time": { type: "meeting-take-time", ...base },
      "meeting-cancel": { type: "meeting-cancel", ...base },
      "meeting-minutes": { type: "meeting-minutes", id: "MT-0001",
        minutes: minutes() },
      "meeting-task-edit": { type: "meeting-task-edit", ...base,
        title: "x y z", ownerId: null, due: null },
      "meeting-task-accept": { type: "meeting-task-accept", ...base,
        taskId: "T-1" },
      "meeting-task-skip": { type: "meeting-task-skip", ...base },
      "meeting-task-undo": { type: "meeting-task-undo", ...base },
    };
    return all[type];
  };
  it("every action type has an audit line naming the meeting", () => {
    for (const t of MEETING_ACTIONS) {
      const line = meetingAudit(sample(t), ctx(host()));
      expect(line, t).not.toBeNull();
      expect(line?.summary, t).not.toMatch(/approved/i);
    }
  });
  it("the audit line of a new meeting names the id it will get", () => {
    const line = meetingAudit(sample("meeting-create"), ctx(host()));
    expect(line?.subject.id).toBe(NEW);
  });
  it("the same actions give the same state", () => {
    expect(create(host())).toEqual(create(host()));
  });
});

describe("calendar and week leave out a declined meeting", () => {
  it("keeps the organiser, drops an invitee who declined", () => {
    const m = find(create(host()), NEW);
    const items = [{ ...m, invitees: m.invitees.map((i) =>
      i.personId === "emp-017" ? { ...i, reply: "declined" as const }
        : i) }];
    const month = m.date.slice(0, 7);
    const at = (me: string) => feedEntries(items, me, month, "en").length;
    expect(at("emp-016")).toBe(1);
    expect(at("emp-017")).toBe(0);
    expect(at("emp-018")).toBe(1);
    const monday = "2026-10-26";
    const wk = (me: string) => meetingsWeek(items, me, monday).days.length;
    expect(wk("emp-016")).toBe(1);
    expect(wk("emp-017")).toBe(0);
  });
});
