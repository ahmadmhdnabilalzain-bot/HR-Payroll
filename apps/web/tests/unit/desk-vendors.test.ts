import { describe, expect, it } from "vitest";
import { standingsDoc } from "../../src/desk/vendors/doc";
import { IDEA, mayOpen, owing, percentWords, standings, totalProposed,
  workingDays } from "../../src/desk/vendors/model";
import { resolveItem } from "../../src/item/resolve";
import { csvOfSheets, sheetsFor } from "../../src/lib/exportData";
import { ctx, d, log, start, t } from "../helpers/desk";

const of = (s: ReturnType<typeof start>, id: string) =>
  standings(ctx(s), s).find((x) => x.vendor.id === id)!;

describe("outsourced vendor check", () => {
  it("counts the working days of the month so far", () => {
    const days = workingDays(ctx(start("hr")), "2026-10-01", "2026-10-27");
    expect(days.length).toBe(19);
    expect(days).not.toContain("2026-10-03");
    expect(days).not.toContain("2026-10-04");
  });
  it("cleaning meets its agreed share, security does not", () => {
    const s = start("hr");
    const clean = of(s, "vnd-clean");
    expect([clean.contracted, clean.checked, clean.missed])
      .toEqual([912, 884, 28]);
    expect(percentWords(clean.coverageTenths)).toBe("96.9");
    expect(clean.met).toBe(true);
    const guard = of(s, "vnd-guard");
    expect([guard.contracted, guard.checked, guard.missed])
      .toEqual([912, 828, 84]);
    expect(percentWords(guard.coverageTenths)).toBe("90.8");
    expect(guard.met).toBe(false);
    expect(owing(clean)).toBe(false);
    expect(owing(guard)).toBe(true);
  });
  it("the proposal is the missed hours at the agreed rate, no more", () => {
    const s = start("hr");
    const guard = of(s, "vnd-guard");
    expect(guard.proposal).toBe(84n * 4_200n);
    expect(totalProposed(standings(ctx(s), s))).toBe(84n * 4_200n);
  });
  it("a recorded check-in for today changes the count, and the last wins",
    () => {
      let s = log(start("hr"), { idea: IDEA, kind: "vendor-checkin",
        ref: "vnd-guard", data: { date: d.people.asOf, people: 2,
          hours: 24 } });
      expect(of(s, "vnd-guard").missed).toBe(84 + 24);
      s = log(s, { idea: IDEA, kind: "vendor-checkin", ref: "vnd-guard",
        data: { date: d.people.asOf, people: 4, hours: 48 } });
      expect(of(s, "vnd-guard").missed).toBe(84);
      const day = of(s, "vnd-guard").shortDays.find((x) => x.recorded);
      expect(day).toBeUndefined();
    });
  it("holds a proposal and its answer in order", () => {
    let s = start("hr");
    expect(of(s, "vnd-guard").proposedTaskId).toBeNull();
    s = log(s, { idea: IDEA, kind: "vendor-answer", ref: "vnd-guard",
      data: { answer: "signed-off" } });
    expect(of(s, "vnd-guard").answer).toBeNull();
    s = log(s, { idea: IDEA, kind: "vendor-propose", ref: "vnd-guard",
      data: { hours: 84, taskId: "task-new-1" } });
    expect(of(s, "vnd-guard").proposedTaskId).toBe("task-new-1");
    expect(of(s, "vnd-guard").answer).toBeNull();
    s = log(s, { idea: IDEA, kind: "vendor-answer", ref: "vnd-guard",
      note: "The hours are not on the timesheet.",
      data: { answer: "declined" } });
    expect(of(s, "vnd-guard").answer).toBe("declined");
    expect(of(s, "vnd-guard").answerNote).toBe(
      "The hours are not on the timesheet.");
  });
  it("a figure proposed to finance does not move with later check-ins",
    () => {
      let s = log(start("hr"), { idea: IDEA, kind: "vendor-propose",
        ref: "vnd-guard", data: { hours: 84, taskId: "task-new-1" } });
      s = log(s, { idea: IDEA, kind: "vendor-answer", ref: "vnd-guard",
        data: { answer: "signed-off" } });
      const before = of(s, "vnd-guard");
      s = log(s, { idea: IDEA, kind: "vendor-checkin", ref: "vnd-guard",
        data: { date: d.people.asOf, people: 2, hours: 24 } });
      const after = of(s, "vnd-guard");
      expect(after.missed).toBe(108);
      expect(after.proposedHours).toBe(84);
      expect(after.proposal).toBe(before.proposal);
      expect(after.proposal).toBe(84n * 4_200n);
      expect(after.answer).toBe("signed-off");
      expect(owing(after)).toBe(true);
      expect(totalProposed(standings(ctx(s), s))).toBe(84n * 4_200n);
    });
  it("names no one: vendor staff are counted", () => {
    const text = JSON.stringify(standings(ctx(start("hr")), start("hr")),
      (_k, v) => typeof v === "bigint" ? String(v) : v)
      .replace(/"vendor":\{[^}]*\}/g, "");
    expect(text).not.toMatch(/emp-\d/);
  });
  it("the file masks the amounts when they are hidden", () => {
    const s = start("hr");
    const doc = standingsDoc(standings(ctx(s), s), d.people.asOf);
    const shown = csvOfSheets(sheetsFor(doc, undefined));
    expect(shown).toMatch(/3528\.00/);
    const hidden = csvOfSheets(sheetsFor(doc, { hideAmounts: true,
      role: "hr" }));
    expect(hidden).not.toMatch(/3528|42\.00|35\.00/);
    expect(hidden).toContain("•");
    const forIt = csvOfSheets(sheetsFor(doc, { hideAmounts: false,
      role: "it" }));
    expect(forIt).not.toMatch(/3528/);
  });
  it("is for HR and the General manager, an item for them only", () => {
    expect(mayOpen(ctx(start("hr")).viewer)).toBe(true);
    for (const r of ["manager", "employee", "it"] as const) {
      expect(mayOpen(ctx(start(r)).viewer), r).toBe(false);
      expect(resolveItem({ d, s: start(r), time: t }, "desk",
        "vendors.vnd-guard").status, r).not.toBe("ok");
    }
    expect(resolveItem({ d, s: start("gm"), time: t }, "desk",
      "vendors.vnd-guard").status).toBe("ok");
    expect(resolveItem({ d, s: start("hr"), time: t }, "desk",
      "vendors.nobody").status).toBe("missing");
  });
  it("an item's words hold no amount", () => {
    const f = resolveItem({ d, s: start("hr"), time: t }, "desk",
      "vendors.vnd-guard");
    if (f.status !== "ok") throw new Error("not ok");
    const m = f.model;
    const words = [m.title, m.what, m.why, m.stateWord, ...m.how,
      ...m.facts.map((x) => x.value)].join(" ");
    expect(words).not.toMatch(/AED|\d,\d{3}/);
    expect(m.pay).toBe(true);
  });
});
