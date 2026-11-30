import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import type { RecOp } from "../../src/demo/recruiting-state";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { inboxNotes } from "../../src/home/inbox/model";
import { bookable, bookedRows } from "../../src/recruiting/ats/slotsView";
import { AR, EN } from "../../src/recruiting/ats/words";
import { intViews } from "../../src/recruiting/log";
import { linkProblem } from "../../src/recruiting/meeting";
import { recruitingNotes } from "../../src/recruiting/tasks";
import { readWeb } from "../helpers/files";

/**
 * Interview slots and links: the https check on the meeting link (a
 * plain field; no meeting is made), the `meetingLink` seam on the
 * interview, the panel's note in the app, the trail lines, who may book
 * and see, and the screens' words in English and Arabic.
 */
const d = buildDemoData();
const on = d.hiring.asOf;
const as = (s: DemoState, role: Role): DemoState => ({ ...s, role });
const step = (s: DemoState, role: Role, op: RecOp): DemoState =>
  reduce(as(s, role), { type: "rec", op, by: personFor(d, role), role,
    on });

const book = (link: string): RecOp => ({ kind: "interview-book",
  candId: "cand-006", stageName: "Screening call", iso: "2026-10-29",
  time: "10:30", panelIds: [personFor(d, "manager")], meetingLink: link,
  notify: true });

describe("the meeting link", () => {
  it("is empty or an https address", () => {
    expect(linkProblem("")).toBeNull();
    expect(linkProblem("https://meet.example.com/abc-123")).toBeNull();
    expect(linkProblem("http://meet.example.com/x")).toBe("not-https");
    expect(linkProblem("meet.example.com")).toBe("not-https");
    expect(linkProblem("https://nohost")).toBe("bad-address");
    expect(linkProblem("https://a b.example")).toBe("bad-address");
    expect(linkProblem(`https://x.example/${"a".repeat(500)}`))
      .toBe("too-long");
  });

  it("sits on the interview as meetingLink, and can change", () => {
    let s = step(INITIAL, "hr", book("https://meet.example.com/a"));
    expect(intViews(d, s).find((i) => i.id === "rint-1")!.meetingLink)
      .toBe("https://meet.example.com/a");
    s = step(s, "hr", { kind: "interview-link", interviewId: "rint-1",
      link: "https://meet.example.com/b", before: "https://meet." +
        "example.com/a" });
    expect(intViews(d, s).find((i) => i.id === "rint-1")!.meetingLink)
      .toBe("https://meet.example.com/b");
    s = step(s, "hr", { kind: "undo", of: 2 });
    expect(intViews(d, s).find((i) => i.id === "rint-1")!.meetingLink)
      .toBe("https://meet.example.com/a");
    expect(intViews(d, INITIAL).every((i) => i.meetingLink === ""))
      .toBe(true);
  });

  it("writes trail lines without the link itself", () => {
    const a = auditFor({ type: "rec", op: book("https://meet.example.com/" +
      "secret"), by: "emp-028", role: "hr", on }, INITIAL, d)!;
    expect(a.action).toBe("people.interview-booked");
    expect(a.summary).toContain("video-meeting link");
    expect(a.summary).not.toContain("secret");
    const b = auditFor({ type: "rec", op: { kind: "interview-link",
      interviewId: "rint-1", link: "", before: "x" }, by: "emp-028",
    role: "hr", on }, INITIAL, d)!;
    expect(b.action).toBe("people.interview-link");
  });
});

describe("telling the panel", () => {
  it("notes each panel member, not the booker, in the app", () => {
    const s = step(INITIAL, "hr", book("https://meet.example.com/a"));
    const mine = recruitingNotes(d, as(s, "manager"));
    expect(mine.map((n) => n.id)).toEqual(["rec:booked:1"]);
    expect(mine[0]!.body).toContain("video-meeting link");
    expect(recruitingNotes(d, as(s, "hr"))).toEqual([]);
    expect(inboxNotes(d, as(s, "manager")).some((n) =>
      n.id === "rec:booked:1")).toBe(true);
  });

  it("makes no note for a booking that did not ask, or once cancelled",
    () => {
      const plain: RecOp = { kind: "interview-book", candId: "cand-006",
        stageName: "Screening call", iso: "2026-10-29", time: "10:30",
        panelIds: [personFor(d, "manager")] };
      const s = step(INITIAL, "hr", plain);
      expect(recruitingNotes(d, as(s, "manager"))).toEqual([]);
      const c = step(step(INITIAL, "hr", book("")), "hr",
        { kind: "interview-cancel", interviewId: "rint-1" });
      expect(recruitingNotes(d, as(c, "manager"))).toEqual([]);
    });
});

describe("who books and who sees", () => {
  it("HR and the GM may book open candidates; IT sees nothing", () => {
    expect(bookable(d, as(INITIAL, "hr")).length).toBeGreaterThan(0);
    expect(bookable(d, as(INITIAL, "hr")).every((b) =>
      ["applied", "screening", "interview"].includes(b.cand.stageNow)))
      .toBe(true);
    expect(bookable(d, as(INITIAL, "it"))).toEqual([]);
    expect(bookedRows(d, as(INITIAL, "it"))).toEqual([]);
    expect(bookedRows(d, as(INITIAL, "employee"))).toEqual([]);
  });

  it("a manager sees the interviews they sit on", () => {
    const s = step(INITIAL, "hr", book(""));
    const me = personFor(d, "manager");
    const rows = bookedRows(d, as(s, "manager"));
    expect(rows.some((r) => r.iv.id === "rint-1")).toBe(true);
    expect(rows.every((r) => r.iv.status === "booked")).toBe(true);
    expect(rows.filter((r) => r.iv.id === "rint-1")
      .every((r) => r.iv.panelIds.includes(me))).toBe(true);
  });
});

describe("the screens' words", () => {
  const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();

  it("have the same keys and placeholders in Arabic", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect([k, holes(AR[k])]).toEqual([k, holes(EN[k])]);
      expect([k, /[؀-ۿ]/.test(AR[k])]).toEqual([k, true]);
    }
  });

  it("make no claim the screens must not", () => {
    const text = Object.values(EN).join("\n");
    expect(text).not.toMatch(/\bAI\b|artificial|smart|intelligen/i);
    expect(text).not.toMatch(/\bapprov|keka|\bbank\b|compliant|lawful/i);
    expect(readWeb("src/recruiting/ats/words-ar.ts"))
      .toContain("NEEDS NATIVE REVIEW");
  });

  it("say nothing smart in the reader's code either", () => {
    for (const f of ["src/recruiting/cv/read.ts",
      "src/recruiting/ats/CvReader.tsx", "src/demo/data/recruiting-cv.ts"]) {
      expect([f, /\bAI\b|smart|artificial/i.test(readWeb(f))])
        .toEqual([f, false]);
    }
  });
});
