import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { mirrorHireplus } from "../../src/hireplus/mirror";
import { HIREPLUS_INITIAL, reduceHirePlus }
  from "../../src/hireplus/state";
import { buildDemoData } from "../../src/demo/data/adapter";
import type { RecOp } from "../../src/demo/recruiting-state";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { candViews, intViews } from "../../src/recruiting/log";
import { linkProblem } from "../../src/recruiting/meeting";
import { reqViews } from "../../src/recruiting/reqs";
import { linkRights } from "../../src/videomeet/access";
import { CONNECTOR_HOST, connectorLink, isConnectorLink }
  from "../../src/videomeet/connector";
import { withVideoLink } from "../../src/videomeet/invite";
import { remindersOf } from "../../src/videomeet/log";
import { reminderAt, reminderState } from "../../src/videomeet/reminders";
import type { VideoOp } from "../../src/videomeet/state";
import { V, say } from "../../src/videomeet/words";

/**
 * Video interview links (the hiring extras' video switch): the connector's
 * deterministic link, the https check, the reminder times and their due
 * state on the demo clock, undo, who may see and change a link, the trail
 * lines and the words in English and Arabic.
 */
const d = buildDemoData();
const on = d.hiring.asOf;
const as = (s: DemoState, role: Role): DemoState => ({ ...s, role });
const act = (s: DemoState, role: Role, op: RecOp): DemoState =>
  reduce(as(s, role), { type: "rec", op, by: personFor(d, role), role, on });
const vid = (s: DemoState, role: Role, op: VideoOp): DemoState =>
  reduce(as(s, role), { type: "videomeet", op, by: personFor(d, role),
    role, on });
const book = (link: string): RecOp => ({ kind: "interview-book",
  candId: "cand-006", stageName: "Screening call", iso: "2026-10-29",
  time: "10:30", panelIds: [personFor(d, "manager")], meetingLink: link,
  notify: true });
const ivOf = (s: DemoState) => intViews(d, s).find((i) => i.id === "rint-1")!;
const addDays = (iso: string, n: number): string => d.hiring.addDays(iso, n);

// The video switch is off by default. HR turns it on for these tests.
mirrorHireplus(reduceHirePlus(HIREPLUS_INITIAL, { type: "hireplus-switch",
  feature: "video", on: true, by: "emp-001", role: "hr", at: "2026-12-01" })
  .hireOn);

describe("the connector link", () => {
  it("is the same link for the same interview, on a host that is not real",
    () => {
      expect(connectorLink("rint-3")).toBe(
        "https://meetings.demo.invalid/room/rint-3");
      expect(connectorLink("rint-3")).toBe(connectorLink("rint-3"));
      expect(CONNECTOR_HOST.endsWith(".invalid")).toBe(true);
    });

  it("passes the https check, and only a connector link counts as made",
    () => {
      expect(linkProblem(connectorLink("rint-3"))).toBeNull();
      expect(isConnectorLink(connectorLink("rint-3"))).toBe(true);
      expect(isConnectorLink("https://meet.example.com/a")).toBe(false);
    });
});

describe("a typed link must be https", () => {
  it("rejects http and javascript: links, accepts https", () => {
    expect(linkProblem("http://meetings.demo.invalid/room/x"))
      .toBe("not-https");
    expect(linkProblem("javascript:alert(1)")).toBe("not-https");
    expect(linkProblem("HTTP://meet.example.com/x")).toBe("not-https");
    expect(linkProblem("https://")).toBe("bad-address");
    expect(linkProblem("https://meet.example.com/room/a")).toBeNull();
  });
});

describe("reminder times", () => {
  it("are 24 hours and 15 minutes before the start", () => {
    expect(reminderAt("2026-10-29", "10:30", "day", addDays))
      .toEqual({ iso: "2026-10-28", time: "10:30" });
    expect(reminderAt("2026-10-29", "10:30", "quarter", addDays))
      .toEqual({ iso: "2026-10-29", time: "10:15" });
  });

  it("move to the day before when the start is just after midnight", () => {
    expect(reminderAt("2026-10-29", "00:10", "quarter", addDays))
      .toEqual({ iso: "2026-10-28", time: "23:55" });
  });
});

describe("due or not due on the demo clock", () => {
  const at = { iso: "2026-10-28", time: "10:30" };
  it("is scheduled until the demo's moment, due at it, sent once marked",
    () => {
      const before = { iso: "2026-10-28", time: "09:00" };
      const exact = { iso: "2026-10-28", time: "10:30" };
      expect(reminderState(at, before, false)).toBe("scheduled");
      expect(reminderState(at, exact, false)).toBe("due");
      expect(reminderState(at, before, true)).toBe("sent");
    });
});

describe("an interview's reminders", () => {
  const base = act(INITIAL, "hr", book(connectorLink("rint-1")));

  it("are scheduled by HR, and show both reminders with their states",
    () => {
      const s = vid(base, "hr", { kind: "remind-set",
        interviewId: "rint-1" });
      const v = remindersOf(d, s, ivOf(s));
      expect(v.scheduled).toBe(true);
      expect(v.rows.map((r) => r.key)).toEqual(["day", "quarter"]);
      // The demo's clock sits at the 24-hour moment: due, not yet 15 min.
      const late = { ...d, hiring: { ...d.hiring, asOf: "2026-10-28" },
        clock: { ...d.clock, demoStart: "10:30" } };
      const w = remindersOf(late as typeof d, s, ivOf(s));
      expect(w.rows.map((r) => r.state)).toEqual(["due", "scheduled"]);
    });

  it("are not made for an interview with no link, or by a non-HR seat",
    () => {
      const none = act(INITIAL, "hr", book(""));
      const s = vid(none, "hr", { kind: "remind-set", interviewId: "rint-1" });
      expect(remindersOf(d, s, ivOf(s)).scheduled).toBe(false);
      const m = vid(base, "manager", { kind: "remind-set",
        interviewId: "rint-1" });
      expect(m.videoLog).toEqual([]);
    });

  it("cannot be scheduled twice, and a sent mark needs a schedule", () => {
    const once = vid(base, "hr", { kind: "remind-set",
      interviewId: "rint-1" });
    const twice = vid(once, "hr", { kind: "remind-set",
      interviewId: "rint-1" });
    expect(twice.videoLog).toHaveLength(1);
    const early = vid(base, "hr", { kind: "remind-sent",
      interviewId: "rint-1", key: "day" });
    expect(early.videoLog).toEqual([]);
  });

  it("the schedule can be taken back, and the trail shows it", () => {
    const s = vid(base, "hr", { kind: "remind-set", interviewId: "rint-1" });
    const seq = s.videoLog[0]!.seq;
    const back = vid(s, "hr", { kind: "undo", of: seq });
    expect(remindersOf(d, back, ivOf(back)).scheduled).toBe(false);
    const a = auditFor({ type: "videomeet", op: { kind: "undo", of: seq },
      by: personFor(d, "hr"), role: "hr", on }, s, d)!;
    expect(a.action).toBe("people.video-undone");
  });
});

describe("the link and its undo", () => {
  it("an undo of the link save puts the previous link back", () => {
    let s = act(INITIAL, "hr", book("https://meet.example.com/a"));
    s = act(s, "hr", { kind: "interview-link", interviewId: "rint-1",
      link: connectorLink("rint-1"), before: "https://meet.example.com/a" });
    expect(ivOf(s).meetingLink).toBe(connectorLink("rint-1"));
    s = act(s, "hr", { kind: "undo", of: 2 });
    expect(ivOf(s).meetingLink).toBe("https://meet.example.com/a");
  });
});

describe("who may see and change a link", () => {
  const s0 = act(INITIAL, "hr", book(connectorLink("rint-1")));
  const rights = (role: Role) => linkRights(d, as(s0, role), ivOf(s0));

  it("HR sees and edits; the General manager sees only", () => {
    expect(rights("hr")).toEqual({ see: true, edit: true });
    expect(rights("gm")).toEqual({ see: true, edit: false });
  });

  it("a panel member sees the interview they sit on, and cannot edit", () => {
    expect(rights("manager")).toEqual({ see: true, edit: false });
  });

  it("employees and IT see no link", () => {
    expect(rights("employee")).toEqual({ see: false, edit: false });
    expect(rights("it")).toEqual({ see: false, edit: false });
  });

  it("a manager off the panel sees it only for their own requisition",
    () => {
      const other = act(INITIAL, "hr", { ...book(connectorLink("rint-1")),
        panelIds: [personFor(d, "hr")] } as RecOp);
      const iv = ivOf(other);
      const cand = candViews(d, other).find((c) => c.id === iv.candidateId)!;
      const req = reqViews(d, other).find((r) =>
        r.key === cand.requisitionId);
      const mine = personFor(d, "manager");
      const hm = req !== undefined && (req.hiringManagerId === mine ||
        req.request.raisedById === mine);
      expect(linkRights(d, as(other, "manager"), iv).see).toBe(hm);
      expect(linkRights(d, as(other, "manager"), iv).edit).toBe(false);
    });
});

describe("the trail lines", () => {
  it("name the interview and never the link", () => {
    const a = auditFor({ type: "videomeet", op: { kind: "connector",
      interviewId: "rint-1" }, by: personFor(d, "hr"), role: "hr", on },
    INITIAL, d)!;
    expect(a.action).toBe("people.video-link-connector");
    expect(a.summary).toContain("Demo meeting connector");
    expect(a.summary).not.toContain("https");
    const b = auditFor({ type: "videomeet", op: { kind: "remind-sent",
      interviewId: "rint-1", key: "day" }, by: personFor(d, "hr"),
    role: "hr", on }, INITIAL, d)!;
    expect(b.action).toBe("people.video-reminder-sent");
    expect(b.summary).toContain("Nothing was sent outside the demo");
  });
});

describe("the words and the invitation", () => {
  it("have the same placeholders in English and Arabic", () => {
    const names = (x: string) => (x.match(/\{\w+\}/g) ?? []).sort().join();
    for (const [k, p] of Object.entries(V)) {
      expect(names(p.en), k).toBe(names(p.ar));
    }
  });

  it("never say approved, and name no real meeting brand", () => {
    const all = Object.values(V).flatMap((p) => [p.en, p.ar]).join(" ");
    expect(all.toLowerCase()).not.toContain("approved");
    expect(/zoom|\bmeet\b|teams|keka/i.test(all)).toBe(false);
    expect(V.create.en).toBe("Create link with Demo meeting connector");
  });

  it("fills the placeholders in the chosen language", () => {
    expect(say("line", "en", { when: "x", date: "d", time: "t", state: "s" }))
      .toBe("x: d at t, s");
  });

  it("adds the link on its own line only when there is one", () => {
    expect(withVideoLink("Hi", "", "en")).toBe("Hi");
    const link = connectorLink("rint-1");
    expect(withVideoLink("Hi", link, "en")).toBe(`Hi\n\nVideo meeting ` +
      `link: ${link}`);
    expect(withVideoLink("Hi", link, "ar").endsWith(link)).toBe(true);
  });
});
