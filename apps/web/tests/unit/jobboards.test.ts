import { describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import { mirrorHireplus } from "../../src/hireplus/mirror";
import { HIREPLUS_INITIAL, reduceHirePlus }
  from "../../src/hireplus/state";
import { maySee, mayAct } from "../../src/jobboards/access";
import { jobBoardAudit } from "../../src/jobboards/audit";
import {
  APPLICANTS,
  CONNECTORS,
  applicantOf,
  arrivalCount,
  connectorById,
  sourceOf,
} from "../../src/jobboards/connectors";
import { reportRows, statusOf, liveJb } from "../../src/jobboards/log";
import { costFromInput } from "../../src/jobboards/shared";
import {
  JB_INITIAL,
  reduceJb,
  type JbAction,
  type JbOp,
  type JbSlice,
} from "../../src/jobboards/state";
import { FAIL, pick, W } from "../../src/jobboards/words";
import mod from "../../src/jobboards/module";
import { REC_INITIAL, type RecSlice } from "../../src/demo/recruiting-state";
import { MOVES_INITIAL, type MovesSlice } from "../../src/demo/moves-state";
import type { JobPost } from "../../src/demo/recruiting-state";

type Slice = JbSlice & RecSlice & MovesSlice;
const BASE: Slice = { ...JB_INITIAL, ...REC_INITIAL, ...MOVES_INITIAL };
const TODAY = "2026-12-01";
const WEEK = "2026-12-08";
const REQ = "req-1";
const PN = "pro-network";
const G2 = "gulf-two";

const post = (over: Partial<JobPost> = {}): JobPost => ({
  title: "Payroll analyst",
  summary: "Runs the monthly payroll checks for the group.",
  duties: ["Check the payroll run"], mustHave: [], niceToHave: [],
  closing: "2026-12-20", place: "Abu Dhabi", ...over,
});

const act = (op: JbOp, role: "hr" | "gm" | "manager" = "hr",
  on = TODAY): JbAction => ({ type: "jobboards", op, by: "emp-001", role,
  on });
const run = (s: Slice, ...as: JbAction[]): Slice =>
  as.reduce((x, a) => reduceJb(x, a), s);
const publish = (id = PN, outcome: JbOp = { kind: "publish", reqKey: REQ,
  connectorId: id, outcome: { ok: true } }) => act(outcome);
const ok = (id = PN) => publish(id);
const status = (s: Slice, id = PN) => statusOf(s.jbLog, REQ, id).status;

// The job boards switch is off by default. HR turns it on for these tests.
mirrorHireplus(reduceHirePlus(HIREPLUS_INITIAL, { type: "hireplus-switch",
  feature: "boards", on: true, by: "emp-001", role: "hr", at: "2026-12-01" })
  .hireOn);

describe("connector registry", () => {
  it("has exactly four connectors with the exact names", () => {
    expect(CONNECTORS.map((c) => c.name.en)).toEqual([
      "Professional network (Demo connector)",
      "Gulf job board one (Demo connector)",
      "Gulf job board two (Demo connector)",
      "General job board (Demo connector)",
    ]);
  });

  it("gives each a kind line and a rule, in both languages", () => {
    for (const c of CONNECTORS) {
      expect(c.kind.en.length).toBeGreaterThan(0);
      expect(c.kind.ar.length).toBeGreaterThan(0);
      expect(c.rule.en.length).toBeGreaterThan(0);
      expect(c.rule.ar.length).toBeGreaterThan(0);
      expect(c.name.ar.length).toBeGreaterThan(0);
    }
    expect(connectorById("nope")).toBeUndefined();
  });

  it("refuses an unreadable posting with the Demo board's reasons", () => {
    expect(CONNECTORS[0]!.build(post({ title: " " }), TODAY, WEEK))
      .toEqual({ ok: false, reason: "no-title" });
    expect(CONNECTORS[3]!.build(post({ summary: "short" }), TODAY, WEEK))
      .toEqual({ ok: false, reason: "no-summary" });
    expect(CONNECTORS[1]!.build(post({ duties: [] }), TODAY, WEEK))
      .toEqual({ ok: false, reason: "no-duties" });
    expect(CONNECTORS[0]!.build(post({ closing: "" }), TODAY, WEEK))
      .toEqual({ ok: false, reason: "no-closing" });
    expect(CONNECTORS[0]!.build(post({ closing: "2026-11-30" }), TODAY,
      WEEK)).toEqual({ ok: false, reason: "past-closing" });
  });

  it("Gulf job board two alone refuses a closing date under 7 days", () => {
    const soon = post({ closing: "2026-12-05" });
    expect(connectorById(G2)!.build(soon, TODAY, WEEK))
      .toEqual({ ok: false, reason: "closing-soon" });
    expect(connectorById(PN)!.build(soon, TODAY, WEEK).ok).toBe(true);
    expect(connectorById(G2)!.build(post(), TODAY, WEEK).ok).toBe(true);
    expect(pick(FAIL["closing-soon"]!, "en")).toMatch(/7 days/);
    expect(pick(connectorById(G2)!.rule, "en")).toMatch(/7 days/);
  });

  it("names every source as a job board, with the connector name", () => {
    expect(sourceOf(connectorById(G2)!)).toBe("Job board: Gulf job board " +
      "two (Demo connector)");
  });
});

describe("publish, update, close and status per board", () => {
  it("starts not published, then publishes to one board", () => {
    expect(status(BASE)).toBe("not-published");
    const s = run(BASE, ok());
    expect(status(s)).toBe("published");
    expect(statusOf(s.jbLog, REQ, PN).ref).toBe("DEMO-0001");
    expect(status(s, G2)).toBe("not-published");
  });

  it("refuses a second publish to a live board (same state)", () => {
    const s = run(BASE, ok());
    expect(reduceJb(s, ok())).toBe(s);
  });

  it("records a refused publish with its reason", () => {
    const s = run(BASE, act({ kind: "publish", reqKey: REQ,
      connectorId: G2, outcome: { ok: false, reason: "closing-soon" } }));
    expect(status(s, G2)).toBe("refused");
    expect(statusOf(s.jbLog, REQ, G2).reason).toBe("closing-soon");
    expect(statusOf(s.jbLog, REQ, G2).posted).toBe(false);
  });

  it("updates only a live posting, and closes it", () => {
    expect(reduceJb(BASE, act({ kind: "update", reqKey: REQ,
      connectorId: PN, outcome: { ok: true } }))).toBe(BASE);
    const live = run(BASE, ok());
    const upd = run(live, act({ kind: "update", reqKey: REQ,
      connectorId: PN, outcome: { ok: true } }));
    expect(status(upd)).toBe("published");
    const shut = run(upd, act({ kind: "close", reqKey: REQ,
      connectorId: PN }));
    expect(status(shut)).toBe("closed");
    expect(statusOf(shut.jbLog, REQ, PN).posted).toBe(true);
    expect(reduceJb(shut, act({ kind: "update", reqKey: REQ,
      connectorId: PN, outcome: { ok: true } }))).toBe(shut);
    expect(status(run(shut, ok()))).toBe("published");
  });

  it("refuses an update to a board that refused the posting", () => {
    const s = run(BASE, act({ kind: "publish", reqKey: REQ,
      connectorId: G2, outcome: { ok: false, reason: "closing-soon" } }));
    expect(reduceJb(s, act({ kind: "update", reqKey: REQ, connectorId: G2,
      outcome: { ok: true } }))).toBe(s);
  });

  it("is HR's only: other roles leave the state as it was", () => {
    expect(reduceJb(BASE, act({ kind: "publish", reqKey: REQ,
      connectorId: PN, outcome: { ok: true } }, "gm"))).toBe(BASE);
    expect(reduceJb(BASE, act({ kind: "publish", reqKey: REQ,
      connectorId: PN, outcome: { ok: true } }, "manager"))).toBe(BASE);
  });

  it("refuses an unknown connector", () => {
    expect(reduceJb(BASE, act({ kind: "publish", reqKey: REQ,
      connectorId: "nope", outcome: { ok: true } }))).toBe(BASE);
  });
});

describe("undo of the latest step for the same position and board", () => {
  it("takes back the latest step only", () => {
    const pub = run(BASE, ok());
    const shut = run(pub, act({ kind: "close", reqKey: REQ,
      connectorId: PN }));
    const close = liveJb(shut.jbLog).at(-1)!.seq;
    const back = reduceJb(shut, act({ kind: "undo", of: close }));
    expect(status(back)).toBe("published");
    expect(liveJb(back.jbLog).length).toBe(1);
  });

  it("refuses to undo a step that is not the latest for its board", () => {
    const pub = run(BASE, ok());
    const first = pub.jbLog[0]!.seq;
    const shut = run(pub, act({ kind: "close", reqKey: REQ,
      connectorId: PN }));
    expect(reduceJb(shut, act({ kind: "undo", of: first }))).toBe(shut);
  });

  it("does not undo a step twice", () => {
    const s = run(BASE, ok());
    const seq = s.jbLog[0]!.seq;
    const back = reduceJb(s, act({ kind: "undo", of: seq }));
    expect(status(back)).toBe("not-published");
    expect(reduceJb(back, act({ kind: "undo", of: seq }))).toBe(back);
  });
});

describe("applications from a board", () => {
  it("counts are deterministic from the demo's date", () => {
    expect(arrivalCount(TODAY, 0, 0)).toBe(arrivalCount(TODAY, 0, 0));
    expect(arrivalCount(TODAY, 0, 0)).toBe(2);
    expect(arrivalCount(TODAY, 0, 1)).toBe(3);
    for (let day = 1; day <= 31; day++) {
      const on = `2026-12-${String(day).padStart(2, "0")}`;
      for (let b = 0; b < 4; b++) {
        const n = arrivalCount(on, 2, b);
        expect(n).toBeGreaterThanOrEqual(1);
        expect(n).toBeLessThanOrEqual(4);
      }
    }
  });

  it("creates the deterministic number, with the source recorded", () => {
    const s = run(BASE, ok(PN), act({ kind: "receive", reqKey: REQ,
      connectorId: PN }));
    const cands = s.recLog.filter((e) => e.op.kind === "cand-add");
    expect(cands).toHaveLength(2);
    for (const e of cands) {
      expect(e.op).toMatchObject({ kind: "cand-add", reqKey: REQ,
        source: "Job board: Professional network (Demo connector)" });
      expect(e.op.kind === "cand-add" && e.op.name.startsWith(
        "Demo applicant")).toBe(true);
    }
    expect(statusOf(s.jbLog, REQ, PN).received).toBe(2);
  });

  it("a second press brings the next batch of fictional applicants", () => {
    const s = run(BASE, ok(PN), act({ kind: "receive", reqKey: REQ,
      connectorId: PN }), act({ kind: "receive", reqKey: REQ,
      connectorId: PN }));
    expect(statusOf(s.jbLog, REQ, PN).received).toBe(5);
  });

  it("refuses to receive before the board is published", () => {
    expect(reduceJb(BASE, act({ kind: "receive", reqKey: REQ,
      connectorId: PN }))).toBe(BASE);
  });

  it("uses only fixed fictional names and placeholder contacts", () => {
    expect(APPLICANTS.every((n) => n.startsWith("Demo applicant")))
      .toBe(true);
    const who = applicantOf(1, 2, 3);
    expect(who.email.endsWith("@example.com")).toBe(true);
    expect(APPLICANTS).toContain(who.name);
  });

  it("undo takes the applicants back while none has moved on", () => {
    const s = run(BASE, ok(PN), act({ kind: "receive", reqKey: REQ,
      connectorId: PN }));
    const back = reduceJb(s, act({ kind: "undo", of: s.jbLog.at(-1)!.seq }));
    expect(statusOf(back.jbLog, REQ, PN).received).toBe(0);
    const undone = back.recLog.filter((e) => e.op.kind === "undo");
    expect(undone).toHaveLength(2);
  });

  it("undo is refused once an applicant has moved on the pipeline", () => {
    const s = run(BASE, ok(PN), act({ kind: "receive", reqKey: REQ,
      connectorId: PN }));
    const seq = s.recLog.find((e) => e.op.kind === "cand-add")!.seq;
    const moved = { ...s, moveSteps: { ...s.moveSteps,
      [`stage:rcand-${seq}`]: { value: "screen", on: TODAY } as never } };
    const latest = moved.jbLog.at(-1)!.seq;
    expect(reduceJb(moved, act({ kind: "undo", of: latest }))).toBe(moved);
  });
});

describe("cost and the report", () => {
  it("parses dirhams to whole fils, and refuses junk", () => {
    expect(costFromInput("1250.5")).toBe(fils(125050n));
    expect(costFromInput("12")).toBe(fils(1200n));
    expect(costFromInput("12.345")).toBeNull();
    expect(costFromInput("")).toBeNull();
  });

  it("records a cost, and the report divides it in whole fils", () => {
    const s = run(BASE, ok(PN), act({ kind: "receive", reqKey: REQ,
      connectorId: PN }), act({ kind: "cost", reqKey: REQ,
      connectorId: PN, amount: fils(100001n) }));
    const rows = reportRows(s.jbLog, [REQ], []);
    const pn = rows.find((r) => r.connectorId === PN)!;
    expect(pn.cost).toBe(fils(100001n));
    expect(pn.costed).toBe(1);
    expect(pn.applications).toBe(2);
    expect(pn.postings).toBe(1);
    expect(pn.perApplication).toBe(fils(50000n));
    const gone = rows.find((r) => r.connectorId === G2)!;
    expect(gone.perApplication).toBeNull();
    expect(gone.cost).toBe(fils(0n));
  });

  it("counts candidates on the pipeline from their board", () => {
    const s = run(BASE, ok(PN), act({ kind: "receive", reqKey: REQ,
      connectorId: PN }));
    const src = sourceOf(connectorById(PN)!);
    const rows = reportRows(s.jbLog, [REQ], [
      { requisitionId: REQ, source: src, closed: false },
      { requisitionId: REQ, source: src, closed: true },
    ]);
    expect(rows.find((r) => r.connectorId === PN)!.onPipeline).toBe(1);
  });

  it("does not count a cost against a position with none", () => {
    const s = run(BASE, ok(PN));
    expect(reportRows(s.jbLog, [REQ], [])
      .find((r) => r.connectorId === PN)!.perApplication).toBeNull();
  });
});

describe("access rules", () => {
  it("the report and the posting screens are for HR and the GM", () => {
    expect(maySee("hr")).toBe(true);
    expect(maySee("gm")).toBe(true);
    for (const role of ["manager", "employee", "it"] as const) {
      expect(maySee(role)).toBe(false);
    }
  });

  it("only HR acts, and not on the chairman's read-only seat", () => {
    expect(mayAct({ role: "hr", readOnly: false })).toBe(true);
    expect(mayAct({ role: "hr", readOnly: true })).toBe(false);
    expect(mayAct({ role: "gm", readOnly: false })).toBe(false);
  });

  it("every area is named for the boards feature and is HR and GM", () => {
    const groups = mod.areas?.() ?? [];
    const areas = groups.flatMap((g) => g.areas);
    expect(areas.length).toBeGreaterThan(0);
    for (const a of areas) {
      expect(a.id.startsWith("hireplus.boards.")).toBe(true);
      expect(a.roles).toEqual(["hr", "gm"]);
    }
    expect(mod.sections).toEqual(["job-boards"]);
  });
});

describe("audit lines", () => {
  const ctx = (s: Slice) => ({ s: s as never, d: {} as never,
    make: (action: string, area: string, subject: unknown,
      summary: string) => ({ action, area, subject, summary }) as never,
    who: "Demo HR" });
  const title = () => "Payroll analyst";

  it("names the board and the position, never an applicant", () => {
    const s = run(BASE, ok(PN));
    const a = act({ kind: "receive", reqKey: REQ, connectorId: PN });
    const line = jobBoardAudit(a, ctx(s) as never, title) as unknown as
      { summary: string; action: string };
    expect(line.action).toBe("people.jobboard-received");
    expect(line.summary).toMatch(/2 demo applications from Professional/);
    expect(line.summary).not.toMatch(/Demo applicant/);
  });

  it("writes a line for a refused board too", () => {
    const a = act({ kind: "publish", reqKey: REQ, connectorId: G2,
      outcome: { ok: false, reason: "closing-soon" } });
    const line = jobBoardAudit(a, ctx(BASE) as never, title) as unknown as
      { summary: string };
    expect(line.summary).toMatch(/refused: closing-soon/);
  });

  it("is registered for the job-board action type", () => {
    const [def] = mod.audit?.() ?? [];
    expect(def?.types).toEqual(["jobboards"]);
  });
});

describe("words", () => {
  it("every line has an English and an Arabic wording", () => {
    for (const [k, v] of Object.entries(W)) {
      expect(v.en, k).toBeTruthy();
      expect(v.ar, k).toBeTruthy();
    }
    expect(JSON.stringify(W)).not.toMatch(/approved/i);
  });

  it("keeps the same placeholders in both languages", () => {
    for (const [k, v] of Object.entries(W)) {
      const en = [...v.en.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
      const ar = [...v.ar.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
      expect(ar, k).toEqual(en);
    }
  });

});
