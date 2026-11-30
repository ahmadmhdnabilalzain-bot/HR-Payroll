import { describe, expect, it } from "vitest";
import { assist, type AssistResult } from "../../src/meetings/assistant";
import { RULES } from "../../src/meetings/rules";
import { AR, EN } from "../../src/meetings/words/assistant";

const TODAY = "2026-10-27"; // a Tuesday
const people = [
  { id: "sara", names: ["Sara Nasser", "Sara"] },
  { id: "omar", names: ["Omar Haddad", "Omar", "عمر"] },
  { id: "khalid", names: ["Khalid"] },
];
const run = (notes: string): AssistResult =>
  assist({ notes, today: TODAY, people });
const one = (line: string) => run(line).tasks[0]!;

describe("rule task-line", () => {
  it("reads name colon", () => {
    const t = one("Khalid: check the cover plan");
    expect(t).toMatchObject({ ownerId: "khalid", rule: "task-line",
      title: "Check the cover plan", due: null, id: "p1" });
  });
  it("reads name dash", () => {
    expect(one("Omar - book the room").title).toBe("Book the room");
  });
  it("allows Action and AI prefixes", () => {
    expect(one("Action: Omar - book the room").ownerId).toBe("omar");
    expect(one("AI: Sara: send the offer").ownerId).toBe("sara");
    expect(one("action item: Sara to send it").rule).toBe("task-modal");
  });
  it("matches full names and any case", () => {
    expect(one("SARA NASSER: ring the agency").ownerId).toBe("sara");
    expect(one("omar: file it").ownerId).toBe("omar");
  });
  it("strips bullets and numbers", () => {
    for (const b of ["- ", "* ", "1. ", "2) ", "• "]) {
      expect(one(`${b}Khalid: call HR`).title).toBe("Call HR");
    }
  });
});

describe("rule task-modal", () => {
  it("handles to, will, shall, needs to, agreed to", () => {
    const cases = ["Sara to send the offer", "Sara will send the offer",
      "Sara shall send the offer", "Sara needs to send the offer",
      "Sara agreed to send the offer"];
    for (const c of cases) {
      expect(one(c)).toMatchObject({ ownerId: "sara",
        title: "Send the offer", rule: "task-modal" });
    }
  });
  it("does not make a task from a name in a sentence", () => {
    const r = run("Sara is on leave next week");
    expect(r.tasks).toEqual([]);
    expect(r.summary).toEqual(["Sara is on leave next week"]);
  });
  it("matches whole words only: Saraya is not Sara", () => {
    expect(run("Saraya to send the offer").tasks).toEqual([]);
    expect(run("Sarah will send it").tasks).toEqual([]);
  });
});

describe("rule task-todo", () => {
  it("makes an ownerless task", () => {
    expect(one("TODO: order the badges")).toMatchObject({ ownerId: null,
      rule: "task-todo", title: "Order the badges" });
  });
  it("gives the name the task when there is one", () => {
    expect(one("TODO: Omar to order badges").ownerId).toBe("omar");
  });
  it("ignores Action with no name", () => {
    expect(run("Action: order the badges").tasks).toEqual([]);
  });
});

describe("rule task-ar", () => {
  it("reads Arabic names and cues", () => {
    expect(one("عمر سيقوم بتحديث الجدول")).toMatchObject({
      ownerId: "omar", rule: "task-ar", title: "بتحديث الجدول" });
    expect(one("عمر سوف يقوم بتحديث الجدول").title).toBe("بتحديث الجدول");
    expect(one("عمر ان يقوم بالحجز").ownerId).toBe("omar");
  });
  it("matches Arabic names as whole words", () => {
    expect(run("عمرو سيقوم بتحديث الجدول").tasks).toEqual([]);
  });
  it("reads an Arabic due date", () => {
    const t = one("عمر سيقوم بتحديث الجدول قبل 2026-11-03");
    expect(t.due).toBe("2026-11-03");
    expect(t.title).toBe("بتحديث الجدول");
  });
});

describe("rule due-date", () => {
  const due = (s: string) => one(`Sara to send the offer ${s}`).due;
  it("reads ISO and day-month forms", () => {
    expect(due("by 2026-11-03")).toBe("2026-11-03");
    expect(due("by 3 Nov")).toBe("2026-11-03");
    expect(due("before 3 November")).toBe("2026-11-03");
    expect(due("due 3rd Nov 2027")).toBe("2027-11-03");
    expect(due("by Nov 3")).toBe("2026-11-03");
  });
  it("a day without a year that has passed means next year", () => {
    expect(due("by 3 Oct")).toBe("2027-10-03");
    expect(due("by Oct 3")).toBe("2027-10-03");
    expect(due("by 27 Oct")).toBe("2026-10-27");
    expect(due("by 3 Oct 2026")).toBe("2026-10-03");
  });
  it("reads weekdays strictly after today", () => {
    expect(due("by Sunday")).toBe("2026-11-01");
    expect(due("on next Sunday")).toBe("2026-11-01");
    expect(due("by Tuesday")).toBe("2026-11-03");
    expect(due("by Wednesday")).toBe("2026-10-28");
  });
  it("reads today, tomorrow, end of week, next week", () => {
    expect(due("by today")).toBe(TODAY);
    expect(due("by tomorrow")).toBe("2026-10-28");
    expect(due("by end of the week")).toBe("2026-10-30");
    expect(due("by next week")).toBe("2026-11-02");
  });
  it("end of week on a Saturday is the next Friday", () => {
    const r = assist({ notes: "Sara to ring by end of week",
      today: "2026-10-31", people });
    expect(r.tasks[0]!.due).toBe("2026-11-06");
  });
  it("keeps a past date as written when it has a year", () => {
    expect(due("by 2026-10-01")).toBe("2026-10-01");
    expect(due("by 3 Jan")).toBe("2027-01-03");
  });
  it("leaves due null with no date or no real date", () => {
    expect(due("")).toBeNull();
    expect(due("by 31 Nov")).toBeNull();
    expect(due("soon")).toBeNull();
  });
  it("removes the date phrase from the title", () => {
    const t = one("Sara to send the offer by Sunday and confirm");
    expect(t.title).toBe("Send the offer and confirm");
    expect(one("Omar will update the roster, due 3 Nov.").title)
      .toBe("Update the roster");
  });
});

describe("rules decision and open", () => {
  it("collects decisions without the prefix", () => {
    const r = run("Decision: move the review\nDecided: keep Sunday\n"
      + "Agreed: no changes\nWe agreed that cover stays\n"
      + "It was decided to wait");
    expect(r.decisions).toEqual(["Move the review", "Keep Sunday",
      "No changes", "Cover stays", "To wait"]);
  });
  it("collects open points", () => {
    const r = run("Open: budget\nOpen point: venue\nQuestion: who leads\n"
      + "To discuss rota\nNext time: hiring\nTBC\nWho covers Thursday?");
    expect(r.open).toEqual(["Budget", "Venue", "Who leads", "To discuss rota",
      "Next time: hiring", "TBC", "Who covers Thursday?"]);
  });
  it("reads Arabic cues", () => {
    const r = run("قرار: تأجيل المراجعة\nمفتوح: الميزانية\nمن يغطي؟");
    expect(r.decisions).toEqual(["تأجيل المراجعة"]);
    expect(r.open).toEqual(["الميزانية", "من يغطي؟"]);
  });
  it("a task line wins over a question mark", () => {
    const r = run("Sara to check the rota?");
    expect(r.tasks).toHaveLength(1);
    expect(r.open).toEqual([]);
  });
});

describe("rule summary and limits", () => {
  it("takes the first three plain lines", () => {
    const r = run("One line here\nTwo lines here\nDecision: x\n"
      + "Three lines here\nFour lines here");
    expect(r.summary).toEqual(["One line here", "Two lines here",
      "Three lines here"]);
  });
  it("falls back to the first line", () => {
    expect(run("Decision: ship it").summary).toEqual(["Decision: ship it"]);
  });
  it("cuts summary lines at 160 characters", () => {
    expect(run("x".repeat(300)).summary[0]).toHaveLength(160);
  });
  it("gives empty arrays for empty notes", () => {
    const empty = { summary: [], decisions: [], open: [], tasks: [] };
    expect(run("")).toEqual(empty);
    expect(run("  \n\n ab \n")).toEqual(empty);
  });
  it("numbers tasks by line, in order of the notes", () => {
    const r = run("Intro line\n\nKhalid: a task\nSara to do it");
    expect(r.tasks.map((t) => t.id)).toEqual(["p3", "p4"]);
  });
  it("proposes at most 40 tasks", () => {
    const notes = Array.from({ length: 60 }, (_, i) =>
      `Sara to do item ${i}`).join("\n");
    const r = run(notes);
    expect(r.tasks).toHaveLength(40);
    expect(r.summary).toHaveLength(3);
  });
  it("reads only the first 8000 characters", () => {
    const notes = `${"x".repeat(7995)}\nSara to do it\nOmar to do more`;
    expect(run(notes).tasks).toHaveLength(0);
    const r = run(`${"x".repeat(7985)}\nSara to do it\nOmar to do more`);
    expect(r.tasks).toHaveLength(1);
  });
  it("strips control characters", () => {
    expect(one("Sara\u0000 to\u0007 send it").title).toBe("Send it");
  });
  it("is deterministic and does not mutate its input", () => {
    const notes = "Sara to a b c by Sunday\nDecision: z\nWho?";
    const a = JSON.stringify(run(notes));
    expect(JSON.stringify(run(notes))).toBe(a);
  });
  it("throws on a bad today", () => {
    expect(() => assist({ notes: "x", today: "tomorrow", people }))
      .toThrow();
  });
});

describe("rules list and words", () => {
  it("every example fires its own rule", () => {
    const owned = ["task-line", "task-modal", "task-todo", "task-ar"];
    for (const r of RULES.filter((x) => owned.includes(x.id))) {
      expect(run(r.example).tasks[0]?.rule).toBe(r.id);
    }
    const d = RULES.find((x) => x.id === "decision")!;
    expect(run(d.example).decisions).toHaveLength(1);
    const o = RULES.find((x) => x.id === "open")!;
    expect(run(o.example).open).toHaveLength(1);
  });
  it("has Arabic text for every rule", () => {
    for (const r of RULES) expect(r.ar.length).toBeGreaterThan(5);
  });
  it("every EN key has an AR key with the same placeholders", () => {
    const holders = (s: string) =>
      (s.match(/\{\w+\}/g) ?? []).sort().join(",");
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const k of Object.keys(EN)) {
      expect(holders(AR[k]!)).toBe(holders(EN[k]!));
      expect(k.startsWith("assist.")).toBe(true);
    }
  });
});
