import { describe, expect, it } from "vitest";
import { waitingCount } from "../../src/demo/approvals";
import { buildDemoData } from "../../src/demo/data/adapter";
import type { Action, DemoState } from "../../src/demo/state";
import { INITIAL, reduce } from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import {
  relationOf,
  visibilityFor,
  visibilityOf,
  viewerOf,
} from "../../src/people/appraisal/access";
import {
  cycleById,
  reviewById,
  reviewViews,
} from "../../src/people/appraisal/model";
import {
  candidates,
  flagsOf,
  lateOf,
  progressOf,
  reviewsToDo,
  spreadBy,
} from "../../src/people/appraisal/progress";

const asText = (x: unknown): string => JSON.stringify(x, (_k, v: unknown) =>
  typeof v === "bigint" ? String(v) : v);
const d = buildDemoData();
const as = (role: DemoState["role"], s = INITIAL): DemoState =>
  ({ ...s, role });
const run = (s: DemoState, ...a: Action[]): DemoState =>
  a.reduce(reduce, s);
const ANNUAL = "cyc-2026";
const Q4 = "cyc-2026-q4";

describe("Annual review 2026 keeps what Home says", () => {
  it("19 of 29 self reviews are in, so 10 are still to come", () => {
    const rows = reviewViews(d, INITIAL, ANNUAL);
    const p = progressOf(rows);
    expect(p.eligible).toBe(29);
    expect(p.selfSent).toBe(19);
    expect(p.eligible - p.selfSent).toBe(10);
    const cy = d.team.cycles().find((x) => x.id === ANNUAL)!;
    expect(cy.eligible - cy.selfDone).toBe(10);
  });
  it("nothing is finalised and the cycle is still at the self review",
    () => {
      expect(cycleById(d, INITIAL, ANNUAL)?.stage).toBe("self");
      expect(reviewViews(d, INITIAL, ANNUAL)
        .filter((r) => r.final !== null)).toHaveLength(0);
    });
});

describe("who may read an appraisal", () => {
  const rel = (role: DemoState["role"], who: string) =>
    relationOf(d, { role, personId: who }, "emp-007");
  it("the person, the manager chain, HR and the GM; never a peer", () => {
    expect(rel("employee", "emp-007")).toBe("self");
    expect(rel("manager", "emp-003")).toBe("chain");
    expect(rel("gm", "emp-001")).toBe("gm");
    expect(rel("hr", "emp-028")).toBe("hr");
    // a peer, a manager of another team, another employee
    expect(rel("employee", "emp-008")).toBe("none");
    expect(rel("manager", "emp-004")).toBe("none");
    expect(rel("manager", "emp-016")).toBe("none");
  });
  it("the IT manager sees none of it, not even their own", () => {
    expect(rel("it", "emp-030")).toBe("none");
    expect(relationOf(d, { role: "it", personId: "emp-030" }, "emp-030"))
      .toBe("none");
    expect(visibilityOf("none", "shared").open).toBe(false);
  });
  it("the line manager chain is the whole line, not only the boss", () => {
    const line = d.team.reportingLine("emp-017").map((p) => p.employeeId);
    expect(line).toEqual(["emp-016", "emp-001"]);
    expect(relationOf(d, { role: "gm", personId: "emp-001" }, "emp-017"))
      .toBe("gm");
  });
  it("the person sees the manager's side only once shared", () => {
    for (const stage of ["self", "manager", "calibration", "signoff"] as
      const) {
      const v = visibilityOf("self", stage);
      expect(v.manager).toBe(false);
      expect(v.final).toBe(false);
      expect(v.pdf).toBe(false);
    }
    const shared = visibilityOf("self", "shared");
    expect(shared.manager && shared.final && shared.pdf).toBe(true);
  });
  it("the manager's private notes never reach the person", () => {
    expect(visibilityOf("self", "shared").notes).toBe(false);
    expect(visibilityOf("chain", "manager").notes).toBe(true);
  });
  it("only HR and the GM see calibration moves and reasons", () => {
    expect(visibilityOf("hr", "calibration").moves).toBe(true);
    expect(visibilityOf("gm", "calibration").moves).toBe(true);
    expect(visibilityOf("chain", "shared").moves).toBe(false);
    expect(visibilityOf("self", "shared").moves).toBe(false);
  });
  it("a manager sees the calibrated rating only after the lock", () => {
    expect(visibilityOf("chain", "calibration").final).toBe(false);
    expect(visibilityOf("chain", "signoff").final).toBe(true);
  });
  it("viewerOf follows the role's person", () => {
    expect(viewerOf(d, "manager").personId).toBe(personFor(d, "manager"));
    expect(visibilityFor(d, viewerOf(d, "employee"), "emp-017", "shared")
      .open).toBe(true);
    expect(visibilityFor(d, viewerOf(d, "employee"), "emp-018", "shared")
      .open).toBe(false);
  });
});

describe("the demo steps", () => {
  const sendSelf = (s: DemoState, id: string): DemoState => run(s, {
    type: "appr-self-send", reviewId: id, on: "2026-10-27",
    form: { ratings: { results: 4 }, comments: {}, achievements: "x",
      wishes: "", training: [] } });
  it("a self review sent moves the count and the status", () => {
    const id = `apr-${ANNUAL}-emp-029`;
    const before = reviewViews(d, INITIAL, ANNUAL);
    expect(before.find((r) => r.id === id)?.status).toBe("not-started");
    const s = sendSelf(INITIAL, id);
    const after = reviewViews(d, s, ANNUAL);
    expect(after.find((r) => r.id === id)?.status).toBe("self-in");
    expect(progressOf(after).selfSent).toBe(20);
  });
  it("a person can take a sent review back until the manager sends", () => {
    const id = `apr-${ANNUAL}-emp-017`;
    const s = run(INITIAL, { type: "appr-self-reopen", reviewId: id,
      form: reviewById(d, INITIAL, id)!.selfForm });
    expect(reviewById(d, s, id)?.selfSent).toBe(false);
    expect(reviewById(d, s, id)?.status).toBe("self-draft");
  });
  it("lock then sign-off walks the stages; the lock holds", () => {
    const s0 = INITIAL;
    expect(cycleById(d, s0, Q4)?.stage).toBe("calibration");
    const s1 = run(s0, { type: "appr-lock", cycleId: Q4, on: "2026-10-27" });
    expect(cycleById(d, s1, Q4)).toMatchObject({ stage: "signoff",
      locked: true });
    const s2 = run(s1, { type: "appr-signoff", cycleId: Q4,
      byId: "emp-001", on: "2026-10-27" });
    expect(cycleById(d, s2, Q4)).toMatchObject({ stage: "shared",
      closed: true, sharedOn: "2026-10-27" });
    expect(reviewViews(d, s2, Q4)[0]?.status).toBe("shared");
  });
  it("a move overrides the rating that stands, in the overlay only", () => {
    const r = reviewViews(d, INITIAL, Q4)[0]!;
    const to = r.finalRating === 5 ? 4 : 5;
    const s = run(INITIAL, { type: "appr-move", move: { id: "m1",
      reviewId: r.id, from: r.finalRating!, to, reason: "Peer view",
      byId: "emp-028", on: "2026-10-27" } });
    expect(reviewById(d, s, r.id)?.finalRating).toBe(to);
    expect(reviewById(d, INITIAL, r.id)?.finalRating).toBe(r.finalRating);
  });
});

describe("calibration finds the seeded outliers", () => {
  const rows = reviewViews(d, INITIAL, Q4);
  it("every review is in and flags are raised by themselves", () => {
    expect(rows.length).toBeGreaterThanOrEqual(12);
    expect(rows.every((r) => r.managerSent)).toBe(true);
    const kinds = new Set(flagsOf(rows).map((f) => f.kind));
    expect(kinds.has("manager-harsh")).toBe(true);
    expect(kinds.has("no-comment")).toBe(true);
  });
  it("giving the rating a reason clears the missing-comment flag", () => {
    const f = flagsOf(rows).find((x) => x.kind === "no-comment")!;
    const r = rows.find((x) => x.id === f.reviewId)!;
    const s = run(INITIAL, { type: "appr-move", move: { id: "m2",
      reviewId: r.id, from: r.finalRating!, to: r.finalRating!,
      reason: "Agreed with the manager", byId: "emp-028",
      on: "2026-10-27" } });
    const after = flagsOf(reviewViews(d, s, Q4));
    expect(after.some((x) => x.reviewId === r.id &&
      x.kind === "no-comment")).toBe(false);
  });
  it("the spread is by department and against the target", () => {
    const by = spreadBy(rows, "department");
    expect(by.length).toBeGreaterThanOrEqual(2);
    expect(by.reduce((n, g) => n + g.count, 0)).toBe(rows.length);
  });
  it("outcomes are proposals with no effect on pay or grade", () => {
    const c = cycleById(d, INITIAL, Q4)!;
    const list = candidates(d, c, rows);
    expect(list.length).toBeGreaterThan(0);
    const before = asText([d.headline(), d.team.appraisals()]);
    run(INITIAL, { type: "appr-proposal", rec: { key: list[0]!.key,
      decision: "task", byId: "emp-028", on: "2026-10-27" } });
    expect(asText([d.headline(), d.team.appraisals()]))
      .toBe(before);
  });
  it("nobody is late today; a self review is late the day after", () => {
    const c = cycleById(d, INITIAL, ANNUAL)!;
    const all = reviewViews(d, INITIAL, ANNUAL);
    expect(lateOf(d, c, all, "2026-10-27")).toEqual([]);
    const late = lateOf(d, c, all, "2026-11-14");
    expect(late.filter((x) => x.kind === "self")).toHaveLength(10);
  });
});

describe("counters stay where they were", () => {
  const ACTIONS: Action[] = [
    { type: "appr-self-send", reviewId: `apr-${ANNUAL}-emp-029`,
      on: "2026-10-27", form: { ratings: {}, comments: {},
        achievements: "", wishes: "", training: [] } },
    { type: "appr-lock", cycleId: Q4, on: "2026-10-27" },
    { type: "appr-signoff", cycleId: Q4, byId: "emp-001",
      on: "2026-10-27" },
    { type: "appr-ack", reviewId: `apr-${Q4}-emp-007`,
      ack: { kind: "disagree", note: "x", on: "2026-10-27" } },
    { type: "appr-remind", reminders: [{ id: "r1", cycleId: ANNUAL,
      reviewId: null, kind: "manual", toId: "emp-029", byId: "emp-028",
      on: "2026-10-27" }] },
    { type: "appr-stage", cycleId: ANNUAL, stage: "manager" },
    { type: "appr-proposal", rec: { key: "k", decision: "task",
      byId: "emp-028", on: "2026-10-27" } },
  ];
  it("Waiting for a decision is the same after every appraisal step", () => {
    for (const role of ["hr", "gm", "manager", "employee"] as const) {
      const base = waitingCount(d, as(role));
      let s = as(role);
      for (const a of ACTIONS) {
        s = run(s, a);
        expect(waitingCount(d, s)).toBe(base);
      }
    }
    expect(waitingCount(d, as("hr"))).toBe(4);
  });
  it("Reviews to do is its own count", () => {
    expect(reviewsToDo(d, as("employee"))).toBe(0);
    expect(reviewsToDo(d, as("manager"))).toBe(2);
    expect(reviewsToDo(d, as("hr"))).toBe(1);
    expect(reviewsToDo(d, as("gm"))).toBe(7);
    const locked = run(as("gm"), { type: "appr-lock", cycleId: Q4,
      on: "2026-10-27" });
    expect(reviewsToDo(d, locked)).toBe(8);
  });
});
