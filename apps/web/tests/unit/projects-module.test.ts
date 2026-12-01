import { readFileSync } from "node:fs";
import { join } from "node:path";
import { enabled as enabledIn } from "@payroll/tenant";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { contractProblems } from "../../src/components/explain/types";
import { registry } from "../../src/kernel/registry";
import { featureAreaOn } from "../../src/feature-switch/mirror";
import { tenantConfig } from "../../src/tenant/tenant";
import { PROJECTS as BILLING } from "../../src/billing/seed";
import { AREAS } from "../../src/projects/areas";
import { hoursExplain, overdueExplain, plannedExplain, progressExplain,
  weekExplain } from "../../src/projects/explain";
import { ASSIGNMENTS, PHASES, PROJECTS, TASKS }
  from "../../src/projects/seed";
import { gridOf, metricsOf, projectsOf, staffOf }
  from "../../src/projects/select";
import { say, WORDS, type WordKey } from "../../src/projects/words";

const d = buildDemoData();
const hr = d.people.personas().hrId;
const start: DemoState = { ...INITIAL, role: "hr" };
const ex = { say: (k: WordKey, v?: Record<string, string | number>) =>
  say("en", k, v), hrs: (m: number) => `${m / 60} h`,
num: (m: number) => String(m / 60) };

/** What the provider does: the action, then its trail entry. */
function run(s: DemoState, a: Parameters<typeof reduce>[1]): DemoState {
  const next = reduce(s, a);
  const e = next === s ? null : auditFor(a, s, d);
  return e === null ? next : reduce(next, { type: "audit-append",
    entry: e });
}
const last = (s: DemoState): string => s.auditAdded.at(-1)?.summary ?? "";

describe("the module is off until switched on", () => {
  it("has no sector, so the tenant leaves it on and the Setup switch " +
    "decides", () => {
    const m = registry().modules.find((x) => x.id === "projects");
    expect(m?.sectors).toBeUndefined();
    const base = tenantConfig();
    expect(enabledIn(base, "projects", registry().modules)).toBe(true);
    expect(featureAreaOn("time.projects")).toBe(false);
  });

  it("gives its areas to HR, the General manager and managers only", () => {
    for (const a of AREAS) {
      expect(a.roles).toEqual(["hr", "gm", "manager"]);
      expect(a.group).toBe("projects");
    }
  });
});

describe("the seed", () => {
  it("links each client project to a billing project and a person", () => {
    for (const p of PROJECTS) {
      if (p.billingProjectId !== null) {
        expect(BILLING.some((b) => b.id === p.billingProjectId)).toBe(true);
      }
      expect(d.people.person(p.ownerId)).toBeDefined();
      expect(p.start <= p.end).toBe(true);
    }
  });

  it("keeps phases, plans and tasks to real projects and people", () => {
    const ids = new Set(PROJECTS.map((p) => p.id));
    for (const x of [...PHASES, ...ASSIGNMENTS]) {
      expect(ids.has(x.projectId)).toBe(true);
    }
    for (const a of ASSIGNMENTS) {
      expect(d.people.person(a.personId)).toBeDefined();
      expect(a.hoursPerWeek).toBeGreaterThan(0);
    }
    for (const t of TASKS) {
      expect(t.linkedTo?.type).toBe("project");
      expect(ids.has(t.linkedTo?.id ?? "")).toBe(true);
      expect(d.people.person(t.assigneeId)).toBeDefined();
    }
  });
});

describe("the reducer and its audit lines", () => {
  const draft = { name: { en: "Branch review", ar: "Branch review" },
    clientId: null, ownerId: hr, billingProjectId: null,
    status: "planning" as const, start: "2026-11-02", end: "2026-12-11" };

  it("makes a project and says so, once", () => {
    const s = run(start, { type: "prj-create", project: draft });
    expect(projectsOf(s).some((p) => p.id === "pj-new-1")).toBe(true);
    expect(last(s)).toMatch(/made the project Branch review/);
    const bad = run(s, { type: "prj-create", project: { ...draft,
      start: "2026-12-12" } });
    expect(bad).toBe(s);
  });

  it("plans a person once for a span and refuses a clash", () => {
    const base = { projectId: "pj-policy", personId: "emp-013",
      hoursPerWeek: 6, from: "2026-11-02", to: "2026-11-27" };
    const s = run(start, { type: "prj-assign", assignment: base });
    expect(staffOf(s, "pj-policy").some((a) => a.personId === "emp-013"))
      .toBe(true);
    expect(last(s)).toMatch(/planned .* on Credit policy refresh for 6 h/);
    expect(run(s, { type: "prj-assign", assignment: { ...base,
      from: "2026-11-20", to: "2026-12-01" } })).toBe(s);
    expect(run(start, { type: "prj-assign", assignment: { ...base,
      hoursPerWeek: 61 } })).toBe(start);
    expect(run(start, { type: "prj-assign", assignment: { ...base,
      hoursPerWeek: 2.5 } })).toBe(start);
  });

  it("takes a person off, a seeded plan included", () => {
    const s = run(start, { type: "prj-unassign", id: "pa-2" });
    expect(staffOf(s, "pj-credit").some((a) => a.id === "pa-2")).toBe(false);
    expect(last(s)).toMatch(/took .* off Credit review pack/);
    expect(run(s, { type: "prj-unassign", id: "pa-2" })).toBe(s);
  });

  it("changes a status and adds a phase", () => {
    let s = run(start, { type: "prj-status", id: "pj-credit",
      status: "on-hold" });
    expect(projectsOf(s).find((p) => p.id === "pj-credit")?.status)
      .toBe("on-hold");
    expect(last(s)).toMatch(/from active to on-hold/);
    expect(run(s, { type: "prj-status", id: "pj-credit",
      status: "on-hold" })).toBe(s);
    s = run(s, { type: "prj-phase", phase: { projectId: "pj-credit",
      name: { en: "Sign-off", ar: "Sign-off" }, start: "2026-12-14",
      end: "2026-12-18" } });
    expect(last(s)).toMatch(/added the phase Sign-off/);
  });

  it("writes no amount and never says approved", () => {
    let s = run(start, { type: "prj-create", project: draft });
    s = run(s, { type: "prj-unassign", id: "pa-1" });
    for (const e of s.auditAdded) {
      expect(e.summary).not.toMatch(/approv|AED|fils/i);
    }
  });
});

describe("tasks come from the shared list", () => {
  it("counts a task made with task-assign and one marked done", () => {
    const s0 = metricsOf(start, projectsOf(start)[0]!, "2026-10-27");
    const before = metricsOf(start, projectsOf(start).find((p) =>
      p.id === "pj-policy")!, "2026-10-27");
    let s = run(start, { type: "task-assign", draft: { title: "Check it",
      assigneeId: "emp-022", assignerId: hr, dueDate: "2026-10-20",
      linkedTo: { type: "project", id: "pj-policy" }, createdBy: hr,
      createdOn: "2026-10-27", note: "" } });
    const p = projectsOf(s).find((x) => x.id === "pj-policy")!;
    const m = metricsOf(s, p, "2026-10-27");
    expect(m.progress.total).toBe(before.progress.total + 1);
    expect(m.overdue.map((t) => t.task.title)).toContain("Check it");
    s = run(s, { type: "task-mark-done", id: "task-new-1", by: hr,
      on: "2026-10-27" });
    expect(metricsOf(s, p, "2026-10-27").progress.done)
      .toBe(before.progress.done + 1);
    expect(s0.progress.total).toBeGreaterThan(0);
  });
});

describe("the week grid", () => {
  const weekOf = (s: DemoState, id: string, week: string) => gridOf(d, s,
    "2026-10-27", 6).rows.find((r) => r.personId === id)?.cells
    .find((c) => c.week === week);

  it("shows who is over capacity from the plans and the shifts", () => {
    const c = weekOf(start, "emp-022", "2026-10-26");
    expect(c?.load).toBe(44 * 60);
    expect(c?.cap.capacity).toBe(40 * 60);
    expect(c?.fit).toBe("over");
    expect(weekOf(start, "emp-023", "2026-11-02")?.fit).toBe("under");
    expect(weekOf(start, "emp-017", "2026-11-02")?.fit).toBe("fit");
  });

  it("takes the National Day holiday off the week's capacity", () => {
    expect(weekOf(start, "emp-022", "2026-11-30")?.cap.capacity)
      .toBe(24 * 60);
  });

  it("counts leave signed off, and leave still waiting takes nothing", () => {
    const wait = weekOf(start, "emp-018", "2026-11-16");
    expect(wait?.cap.capacity).toBe(40 * 60);
    expect(wait?.waiting).toBe(5);
    const req = d.people.leaveRequests().find((r) =>
      r.employeeId === "emp-018" && r.status === "pending");
    const signed: DemoState = { ...start,
      decided: { [req?.approvalId ?? ""]: "approve" } };
    const done = weekOf(signed, "emp-018", "2026-11-16");
    expect(done?.cap.leave).toBe(40 * 60);
    expect(done?.cap.capacity).toBe(0);
    expect(done?.fit).toBe("over");
  });

  it("leaves a project on hold out of the load", () => {
    const held = run(start, { type: "prj-status", id: "pj-policy",
      status: "on-hold" });
    expect(weekOf(held, "emp-022", "2026-10-26")?.load).toBe(32 * 60);
    expect(weekOf(held, "emp-022", "2026-10-26")?.skipped).toBe(true);
  });
});

describe("every figure has a working that adds up", () => {
  it("passes the explain contract", () => {
    const p = projectsOf(start).find((x) => x.id === "pj-credit")!;
    const m = metricsOf(start, p, "2026-10-27");
    const cell = gridOf(d, start, "2026-10-27", 2).rows[0]!.cells[0]!;
    const list = [
      weekExplain(ex, { personId: "x", name: "X", date: "26 October",
        cap: cell.cap, waiting: 2, skipped: true, loads: [{ project: "P",
          minutes: 600 }, { project: "Q", minutes: 300 }] }),
      progressExplain(ex, { id: p.id, project: "P", progress: m.progress }),
      hoursExplain(ex, { id: p.id, project: "P", plan: m.plan,
        perPerson: [{ name: "A", minutes: 300 },
          { name: "B", minutes: 120 }] }),
      plannedExplain(ex, { id: p.id, project: "P",
        list: m.staff.map((a) => ({ a, name: a.personId })) }),
      overdueExplain(ex, { id: p.id, project: "P", today: "2026-10-27",
        titles: ["One", "Two"] })];
    for (const e of list) expect(contractProblems(e), e.id).toEqual([]);
  });
});

describe("the words", () => {
  const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();
  const pairs = Object.entries(WORDS) as [WordKey, readonly [string,
    string]][];

  it("has English and Arabic for every key, with the same holes", () => {
    for (const [key, [en, ar]] of pairs) {
      expect([key, en.trim() === ""]).toEqual([key, false]);
      expect([key, /[؀-ۿ]/.test(ar)]).toEqual([key, true]);
      expect([key, holes(ar)]).toEqual([key, holes(en)]);
    }
  });

  it("never says approved, and marks the Arabic for review", () => {
    const text = pairs.map(([, [en]]) => en).join("\n");
    expect(text).not.toMatch(/\bapprov/i);
    const own = join(__dirname, "..", "..", "src", "projects");
    for (const f of ["words.ts", "areas.ts"]) {
      expect(readFileSync(join(own, f), "utf8"))
        .toMatch(/NEEDS NATIVE REVIEW: the Arabic labels are authored by/);
    }
  });
});
