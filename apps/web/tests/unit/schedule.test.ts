import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { filesUnder } from "../helpers/files";
import { ALL_AREAS } from "../../src/nav/areas";
import { addDays, nextRun, runsBetween, weekdayOf }
  from "../../src/schedule/dates";
import { logFor, rowsFor, rowsOf, runLog } from "../../src/schedule/derive";
import { SCHEDULABLE, DELIVERY } from "../../src/schedule/model";
import { schedNotes } from "../../src/schedule/notes";
import { buildRun } from "../../src/schedule/run";
import { whyNot, type Ctx, type Draft } from "../../src/schedule/rules";
import { tableOf } from "../../src/schedule/rows";
import { seedRows, seedSchedules } from "../../src/schedule/seed";
import { WORDS } from "../../src/schedule/words";

const d = buildDemoData();
const p = d.people.personas();
const start = (role: DemoState["role"] = "hr"): DemoState =>
  ({ ...INITIAL, role });

describe("the demo calendar", () => {
  it("knows the weekday and the next run, with no wall clock", () => {
    expect(d.people.asOf).toBe("2026-10-27");
    expect(weekdayOf("2026-10-27")).toBe(2);
    const now = "2026-10-27T09:00";
    expect(nextRun({ freq: "daily", weekday: 0, day: 1 }, "07:00", now))
      .toBe("2026-10-28T07:00");
    expect(nextRun({ freq: "daily", weekday: 0, day: 1 }, "09:30", now))
      .toBe("2026-10-27T09:30");
    expect(nextRun({ freq: "weekly", weekday: 1, day: 1 }, "08:00", now))
      .toBe("2026-11-02T08:00");
    expect(nextRun({ freq: "monthly", weekday: 0, day: 1 }, "07:30", now))
      .toBe("2026-11-01T07:30");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(runsBetween({ freq: "weekly", weekday: 1, day: 1 }, "08:00",
      "2026-10-01T00:00", now)).toHaveLength(4);
  });
  it("uses no Date.now and no new Date", () => {
    const dir = join(__dirname, "..", "..", "src", "schedule");
    for (const f of filesUnder("src/schedule", [".ts", ".tsx"])) {
      const text = readFileSync(join(__dirname, "..", "..", f), "utf8");
      expect([f, /Date\.now\(|new Date\(/.test(text)]).toEqual([f, false]);
    }
    expect(dir).toContain("schedule");
  });
});

describe("the seeded schedules and log", () => {
  it("has four schedules and about ten runs, the same every time", () => {
    const st = start();
    expect(rowsOf(d, st)).toHaveLength(4);
    const log = runLog(d, st);
    expect(log.length).toBeGreaterThanOrEqual(9);
    expect(log.length).toBeLessThanOrEqual(11);
    expect(runLog(d, st)).toEqual(log);
    expect(log.some((r) => r.outcome === "failed")).toBe(true);
    expect(log.every((r) => r.at <= "2026-10-27T09:00")).toBe(true);
  });
  it("pauses the fourth and gives it no next run", () => {
    const row = rowsOf(d, start()).find((r) => r.s.id === "sched-seed-4")!;
    expect(row.status).toBe("paused");
    expect(row.next).toBeNull();
  });
  it("keeps next runs after the demo's now", () => {
    for (const r of rowsOf(d, start())) {
      if (r.next !== null) expect(r.next > "2026-10-27T09:00").toBe(true);
    }
  });
  it("seeds row counts equal to the report builders' own", async () => {
    for (const s of seedSchedules(d)) {
      if (s.source.kind !== "report") continue;
      const t = await tableOf(s.source.areaId, d, start());
      expect([s.id, t.rows.length])
        .toEqual([s.id, seedRows(d, s.source.areaId)]);
    }
  });
  it("lists every schedulable report in the registry", () => {
    for (const r of SCHEDULABLE) {
      expect(ALL_AREAS.some((a) => a.id === r.areaId)).toBe(true);
    }
  });
});

describe("actions", () => {
  const paused = reduce(start(), { type: "sched-pause", id: "sched-seed-1",
    by: p.hrId, on: "2026-10-27" });
  it("pauses, resumes and deletes with marks", () => {
    expect(rowsOf(d, paused).find((r) => r.s.id === "sched-seed-1")!.status)
      .toBe("paused");
    const back = reduce(paused, { type: "sched-resume", id: "sched-seed-1" });
    expect(rowsOf(d, back).find((r) => r.s.id === "sched-seed-1")!.status)
      .toBe("active");
    const unpaused = reduce(start(), { type: "sched-resume",
      id: "sched-seed-4" });
    expect(rowsOf(d, unpaused).find((r) => r.s.id === "sched-seed-4")!
      .status).toBe("active");
    const gone = reduce(back, { type: "sched-delete", id: "sched-seed-1",
      by: p.hrId, on: "2026-10-27" });
    expect(rowsOf(d, gone)).toHaveLength(3);
    const still = reduce(gone, { type: "sched-resume", id: "sched-seed-1" });
    expect(rowsOf(d, still)).toHaveLength(3);
  });
  it("adds a schedule and shows only own ones to a manager", () => {
    const s = reduce(start(), { type: "sched-add", schedule: {
      name: "Mine", source: { kind: "report", areaId: "reports.leave" },
      freq: "daily", weekday: 0, day: 1, time: "06:00", format: "csv",
      recipients: [{ kind: "person", id: p.managerId }],
      ownerId: p.managerId, createdOn: "2026-10-27" } });
    expect(rowsOf(d, s)).toHaveLength(5);
    expect(rowsFor(d, { ...s, role: "manager" }).map((r) => r.s.name))
      .toEqual(["Mine"]);
    expect(rowsFor(d, { ...s, role: "employee" })).toEqual([]);
    expect(logFor(d, { ...s, role: "employee" })).toEqual([]);
  });
});

describe("the rules", () => {
  const ctx = (role: Ctx["role"], over: Partial<Ctx> = {}): Ctx => ({
    role, readOnly: false, me: p.managerId, hrId: p.hrId, gmId: p.gmId,
    team: [p.managerId, "emp-020"], nameOf: (id) => id,
    mayOpen: () => true, ...over });
  const draft = (over: Partial<Draft> = {}): Draft => ({ name: "X",
    areaId: "reports.headcount", recipients: [{ kind: "role", role: "hr" }],
    freq: "daily", weekday: 1, day: 1, time: "08:00", format: "csv", ...over });
  const word = (r: string): string => r;
  it("blocks a report with pay for someone who cannot see pay", () => {
    const pay = draft({ areaId: "reports.summary", recipients: [
      { kind: "person", id: p.hrId }, { kind: "person", id: "emp-020" }] });
    expect(whyNot(ctx("hr"), pay, word)).toEqual({ code: "pay-recipient",
      who: "emp-020" });
    expect(whyNot(ctx("hr"), draft({ areaId: "reports.summary",
      recipients: [{ kind: "role", role: "it" }] }), word)?.code)
      .toBe("pay-recipient");
    expect(whyNot(ctx("hr"), draft(), word)).toBeNull();
    expect(whyNot(ctx("hr"), draft({ areaId: "reports.summary" }), word))
      .toBeNull();
  });
  it("keeps a manager to their team and the reports they can open", () => {
    expect(whyNot(ctx("manager"), draft({ recipients: [
      { kind: "person", id: "emp-099" }] }), word)?.code)
      .toBe("outside-team");
    expect(whyNot(ctx("manager"), draft({ recipients: [
      { kind: "role", role: "hr" }] }), word)?.code).toBe("outside-team");
    expect(whyNot(ctx("manager", { mayOpen: () => false }), draft(), word)
      ?.code).toBe("not-open");
    expect(whyNot(ctx("manager"), draft({ recipients: [
      { kind: "person", id: "emp-020" }] }), word)).toBeNull();
    expect(whyNot(ctx("employee"), draft(), word)?.code).toBe("role");
  });
  it("checks the time, the day and the name", () => {
    expect(whyNot(ctx("hr"), draft({ time: "8:5" }), word)?.code)
      .toBe("time");
    expect(whyNot(ctx("hr"), draft({ freq: "monthly", day: 31 }), word)
      ?.code).toBe("day");
    expect(whyNot(ctx("hr"), draft({ name: " " }), word)?.code)
      .toBe("name");
  });
});

describe("Run now (demo)", () => {
  it("counts the report's own rows and writes a note per recipient",
    async () => {
      const st = start();
      const s = seedSchedules(d)[2]!;
      const run = await buildRun(d, st, s);
      const t = await tableOf("reports.documents", d, st);
      expect(run.rows).toBe(t.rows.length);
      expect(run.outcome).toBe("queued");
      expect(run.bytes).toBeGreaterThan(0);
      expect(run.at).toBe("2026-10-27T09:00");
      const after = reduce(st, { type: "sched-run", run });
      expect(runLog(d, after)[0]!.manual).toBe(true);
      expect(schedNotes(d, after).map((n) => n.body)).toEqual([
        `A scheduled report ran: ${run.rows} rows, as CSV. ${DELIVERY}.`]);
      expect(schedNotes(d, { ...after, role: "gm" })).toEqual([]);
    });
  it("masks pay in the file while amounts are hidden", async () => {
    const hidden = { ...start(), hideAmounts: true };
    const s = { ...seedSchedules(d)[0]!, format: "csv" as const };
    const run = await buildRun(d, hidden, s);
    expect(run.masked).toBe(true);
    const shown = await buildRun(d, start(), s);
    expect(shown.masked).toBe(false);
    expect(run.bytes).not.toBe(shown.bytes);
    expect(run.rows).toBe(6);
  });
});

describe("the words", () => {
  const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();
  it("has both languages, the same holes, and no email claim", () => {
    for (const [k, [en, ar]] of Object.entries(WORDS)) {
      expect([k, ar.trim() === "" || en.trim() === ""]).toEqual([k, false]);
      expect([k, holes(ar)]).toEqual([k, holes(en)]);
      expect([k, /[؀-ۿ]/.test(ar) || /^[\w{}:\s]+$/.test(ar)])
        .toEqual([k, true]);
    }
    const all = Object.values(WORDS).map(([en]) => en).join("\n");
    expect(all).not.toMatch(/\bapprov|keka|compliant|certified/i);
    expect(WORDS.delivery[0]).toBe("Queued to the in-app inbox");
  });
});
