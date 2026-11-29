import { describe, expect, it } from "vitest";
import { reduce } from "../../src/demo/state";
import { queueDoc, runSheetDoc } from "../../src/desk/courier/doc";
import { courierItem } from "../../src/desk/courier/item";
import { IDEA, jobsOf, mayOpen, readyToSend, stepEntry }
  from "../../src/desk/courier/model";
import { ctx, d, log, start, t } from "../helpers/desk";

const step = (s: ReturnType<typeof start>, ref: string, name: string) =>
  log(s, { idea: IDEA, kind: "paper-step", ref, data: { step: name } });

describe("paper letters", () => {
  const c = ctx(start("hr"));
  const jobs = jobsOf(c, c.s);
  it("holds the sample jobs, soonest due first", () => {
    expect(jobs.map((j) => j.id)).toEqual(["paper-1", "paper-2", "paper-3"]);
    expect(jobs.every((j) => j.next === "printed")).toBe(true);
    expect(jobs[0]!.state).toBe("waiting");
  });
  it("takes a job one step at a time, in order", () => {
    const s1 = step(c.s, "paper-1", "printed");
    const s2 = step(s1, "paper-1", "signed");
    const j = jobsOf(ctx(s2), s2).find((x) => x.id === "paper-1")!;
    expect(j.done.map((x) => x.step)).toEqual(["printed", "signed"]);
    expect(j.next).toBe("stamped");
    expect(stepEntry(j)).toEqual({ idea: IDEA, kind: "paper-step",
      ref: "paper-1", data: { step: "stamped" } });
  });
  it("ignores a step logged out of order", () => {
    const s1 = step(c.s, "paper-2", "stamped");
    const j = jobsOf(ctx(s1), s1).find((x) => x.id === "paper-2")!;
    expect(j.done).toEqual([]);
    expect(j.next).toBe("printed");
  });
  it("delivered is the end: nothing is left to do", () => {
    let s = c.s;
    for (const n of ["printed", "signed", "stamped", "sent", "delivered"]) {
      s = step(s, "paper-3", n);
    }
    const j = jobsOf(ctx(s), s).find((x) => x.id === "paper-3")!;
    expect(j.state).toBe("delivered");
    expect(stepEntry(j)).toBeNull();
    expect(jobsOf(ctx(s), s).at(-1)!.id).toBe("paper-3");
  });
  it("a late job is one past its due date and not delivered", () => {
    const late = jobsOf({ ...c, asOf: "2026-11-03" }, c.s);
    expect(late.map((j) => j.state)).toEqual(["late", "late", "waiting"]);
  });
  it("collects the stamped ones for a run, and an undo takes them back",
    () => {
      let s = c.s;
      for (const n of ["printed", "signed", "stamped"]) {
        s = step(s, "paper-1", n);
        s = step(s, "paper-2", n);
      }
      const ready = readyToSend(jobsOf(ctx(s), s));
      expect(ready.map((j) => j.id)).toEqual(["paper-1", "paper-2"]);
      const sheet = runSheetDoc(ctx(s), ready);
      const table = sheet.sections[0]!.table!;
      expect(table.rows.length).toBe(2);
      expect(table.columns.at(-1)).toMatch(/Received by/);
      const back = reduce(s, { type: "desk-unlog", seq: 6 });
      expect(readyToSend(jobsOf(ctx(back), back)).length).toBe(1);
    });
  it("a signed letter of a wet-ink kind joins the queue by itself", () => {
    const template = d.signing.templates.find((x) =>
      x.signing === "salary-certificate")!;
    const ask = { id: "ask-7", templateId: template.id, name: template.name,
      body: template.body, letterhead: template.letterhead,
      showsPay: template.showsPay, type: "salary-certificate" as const,
      employeeId: "emp-017", choices: {}, addressee: "A consulate",
      chain: [{ order: 1, name: "HR manager", personId: "emp-028",
        role: "hr" as const, condition: null }], workingDays: 1,
      sentOn: "2026-10-26", by: "emp-017", role: "employee" as const,
      reference: "REQ-7" };
    const s0 = { ...c.s, catAsks: [ask] } as typeof c.s;
    const waiting = jobsOf(ctx(s0), s0);
    expect(waiting.some((j) => j.id === "ask-ask-7")).toBe(false);
    const s1 = { ...s0, askMarks: [{ seq: 1, askId: "ask-7", order: 1,
      verdict: "signed" as const, by: "emp-028", name: "HR manager",
      title: "HR manager", role: "hr" as const, on: "2026-10-27",
      comment: null }] } as typeof c.s;
    const live = jobsOf(ctx(s1), s1).find((j) => j.id === "ask-ask-7")!;
    expect(live.source).toBe("letter");
    expect(live.destination).toBe("A consulate");
    expect(live.dueOn).toBe("2026-10-30");
  });
  it("shows only HR and the General manager", () => {
    expect(mayOpen(c.viewer)).toBe(true);
    for (const role of ["manager", "employee", "it"] as const) {
      expect(mayOpen(ctx(start(role)).viewer), role).toBe(false);
    }
    expect(mayOpen(ctx({ ...start("gm"), readOnly: true }).viewer))
      .toBe(false);
  });
  it("keeps the letter's contents out of the files and the item page", () => {
    const doc = queueDoc(c, jobs);
    expect(JSON.stringify(doc)).not.toMatch(/AED|"fils"|salary of/i);
    const item = courierItem({ d, s: c.s, time: t }, "paper-1", c.viewer);
    expect(item?.pay).toBe(false);
    expect(item?.stateWord).toBe("Next: printed");
    const emp = ctx(start("employee"));
    expect(courierItem({ d, s: emp.s, time: t }, "paper-1", emp.viewer))
      .toBeNull();
  });
});
